import fs from 'fs/promises'
import path from 'path'

import { BigNumber, ethers } from 'ethers'
import { task, types } from 'hardhat/config'
import { HardhatRuntimeEnvironment } from 'hardhat/types'

import { EndpointId, endpointIdToNetwork } from '@layerzerolabs/lz-definitions'

import { getBlockExplorerLink } from './utils'

interface WiringTransaction {
    Endpoint: string
    OmniAddress: string
    Description: string
    Data: string
}

interface IndexedWiringTransaction extends WiringTransaction {
    manifestIndex: number
}

interface WiringTaskArgs {
    txnsFile: string
    start?: number
    count?: number
    omniAddress?: string
    match?: string
    gasBumpBps: number
    execute: boolean
}

function resolveEndpointId(endpointName: string): number {
    const endpointId = (EndpointId as Record<string, string | number>)[endpointName]

    if (typeof endpointId !== 'number') {
        throw new Error(`Unsupported Endpoint value in manifest: ${endpointName}`)
    }

    return endpointId
}

function summarizeError(error: unknown): string {
    if (error instanceof Error) {
        return error.message
    }

    return String(error)
}

function formatGasEstimate(gasEstimate?: BigNumber): string {
    return gasEstimate ? gasEstimate.toString() : 'unavailable'
}

function validateTransaction(tx: WiringTransaction, manifestIndex: number): IndexedWiringTransaction {
    if (!tx.Endpoint || !tx.OmniAddress || !tx.Description || !tx.Data) {
        throw new Error(
            `Transaction at manifest index ${manifestIndex} is missing one of Endpoint/OmniAddress/Description/Data`
        )
    }

    if (!ethers.utils.isAddress(tx.OmniAddress)) {
        throw new Error(`Transaction at manifest index ${manifestIndex} has an invalid OmniAddress: ${tx.OmniAddress}`)
    }

    if (!ethers.utils.isHexString(tx.Data)) {
        throw new Error(`Transaction at manifest index ${manifestIndex} has invalid calldata in Data`)
    }

    resolveEndpointId(tx.Endpoint)

    return {
        ...tx,
        manifestIndex,
        OmniAddress: ethers.utils.getAddress(tx.OmniAddress),
    }
}

async function loadTransactions(txnsFile: string): Promise<IndexedWiringTransaction[]> {
    const resolvedPath = path.resolve(process.cwd(), txnsFile)
    const raw = await fs.readFile(resolvedPath, 'utf8')
    const parsed = JSON.parse(raw) as unknown

    if (!Array.isArray(parsed)) {
        throw new Error(`Expected ${resolvedPath} to contain a JSON array of transactions`)
    }

    return parsed.map((item, manifestIndex) => validateTransaction(item as WiringTransaction, manifestIndex))
}

function selectTransactions(
    transactions: IndexedWiringTransaction[],
    networkEid: number,
    args: WiringTaskArgs
): IndexedWiringTransaction[] {
    const omniAddressFilter = args.omniAddress ? ethers.utils.getAddress(args.omniAddress) : undefined
    const matchFilter = args.match?.toLowerCase()
    const start = args.start ?? 0

    if (start < 0) {
        throw new Error('--start must be greater than or equal to 0')
    }

    if (args.count != null && args.count < 1) {
        throw new Error('--count must be greater than 0 when provided')
    }

    const filtered = transactions.filter((tx) => {
        if (resolveEndpointId(tx.Endpoint) !== networkEid) {
            return false
        }

        if (omniAddressFilter && tx.OmniAddress !== omniAddressFilter) {
            return false
        }

        return (
            !matchFilter ||
            tx.Description.toLowerCase().includes(matchFilter) ||
            tx.OmniAddress.toLowerCase().includes(matchFilter) ||
            tx.Data.toLowerCase().includes(matchFilter)
        )
    })

    return args.count == null ? filtered.slice(start) : filtered.slice(start, start + args.count)
}

async function runWiringTask(args: WiringTaskArgs, hre: HardhatRuntimeEnvironment): Promise<void> {
    const networkEid = hre.network.config.eid as EndpointId | undefined

    if (networkEid == null) {
        throw new Error('This task requires a configured network with an eid. Pass --network <name>.')
    }

    const provider = hre.ethers.provider
    const signer = (await hre.ethers.getSigners())[0]

    if (!signer) {
        throw new Error(
            'No signer is available for this network. Check LEDGER_ACCOUNT, PRIVATE_KEY, or MNEMONIC in your .env file.'
        )
    }

    const signerAddress = await signer.getAddress()
    const providerNetwork = await provider.getNetwork()
    const transactions = await loadTransactions(args.txnsFile)
    const selected = selectTransactions(transactions, networkEid, args)
    const networkName = endpointIdToNetwork(networkEid)

    console.log(`\nNetwork: ${hre.network.name} (${networkName})`)
    console.log(`Chain ID: ${providerNetwork.chainId}`)
    console.log(`Signer: ${signerAddress}`)
    console.log(`Mode: ${args.execute ? 'EXECUTE' : 'DRY RUN'}`)
    console.log(`Manifest: ${path.resolve(process.cwd(), args.txnsFile)}`)
    console.log(`Selected transactions: ${selected.length}`)

    if (selected.length === 0) {
        console.log('No transactions matched the provided filters for this network.')
        return
    }

    for (const [index, tx] of selected.entries()) {
        const txNumber = index + 1
        const request = {
            to: tx.OmniAddress,
            data: tx.Data,
            value: 0,
            from: signerAddress,
        }

        let gasEstimate: BigNumber | undefined
        let gasEstimateError: string | undefined

        try {
            gasEstimate = await provider.estimateGas(request)
        } catch (error) {
            gasEstimateError = summarizeError(error)
        }

        console.log(`\n[${txNumber}/${selected.length}] manifest index ${tx.manifestIndex}`)
        console.log(`Target: ${tx.OmniAddress}`)
        console.log(`Description: ${tx.Description}`)
        console.log(`Calldata: ${tx.Data}`)
        console.log(`Estimated gas: ${formatGasEstimate(gasEstimate)}`)

        if (gasEstimateError) {
            console.log(`Gas estimation note: ${gasEstimateError}`)
        }

        if (!args.execute) {
            continue
        }

        if (!gasEstimate) {
            throw new Error(
                `Cannot execute manifest index ${tx.manifestIndex} because gas estimation failed. Review the error above or rerun in dry-run mode.`
            )
        }

        const gasLimit = gasEstimate.mul(args.gasBumpBps).add(9_999).div(10_000)
        console.log(`Gas limit: ${gasLimit.toString()}`)
        console.log('Waiting for Ledger confirmation...')

        const response = await signer.sendTransaction({
            to: request.to,
            data: request.data,
            value: request.value,
            gasLimit,
        })

        console.log(`Submitted: ${response.hash}`)
        const receipt = await response.wait()
        console.log(`Confirmed in block ${receipt.blockNumber}`)

        const explorerLink = await getBlockExplorerLink(networkEid, response.hash)
        if (explorerLink) {
            console.log(`Explorer: ${explorerLink}`)
        }
    }

    if (!args.execute) {
        console.log('\nDry run complete. Re-run with --execute to broadcast these transactions.')
    }
}

task('lz:wiring:send', 'Preview or send raw wiring transactions from a JSON manifest for the selected network')
    .addOptionalParam('txnsFile', 'Path to the wiring transaction manifest JSON file', 'wiring-txns.json', types.string)
    .addOptionalParam(
        'start',
        "Start offset within this network's filtered transactions (0-based)",
        undefined,
        types.int
    )
    .addOptionalParam('count', 'Number of transactions to process after --start', undefined, types.int)
    .addOptionalParam(
        'omniAddress',
        'Only include transactions targeting this contract address',
        undefined,
        types.string
    )
    .addOptionalParam(
        'match',
        'Case-insensitive text filter applied to Description, OmniAddress, and Data',
        undefined,
        types.string
    )
    .addOptionalParam('gasBumpBps', 'Gas limit multiplier in basis points (12000 = 120%)', 12000, types.int)
    .addFlag('execute', 'Broadcast the matching transactions instead of only previewing them')
    .setAction(runWiringTask)
