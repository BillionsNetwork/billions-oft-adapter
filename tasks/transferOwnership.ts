import fs from 'fs/promises'
import path from 'path'

import { ethers } from 'ethers'
import { task, types } from 'hardhat/config'
import { HardhatRuntimeEnvironment } from 'hardhat/types'

import { getBlockExplorerLink } from './utils'

const PROXY_SUFFIX = '_Proxy.json'
const PROXY_ADMIN_SUFFIX = '_ProxyAdmin.json'

const TRANSFER_OWNERSHIP_ABI = ['function transferOwnership(address newOwner)']
const OAPP_ABI = ['function setDelegate(address delegate)']

interface TransferOwnershipArgs {
    newOwner: string
    gasBumpBps: number
    execute: boolean
}

interface ProxyPair {
    name: string
    proxyAddress: string
    proxyAdminAddress: string
}

async function loadProxyPairs(networkName: string): Promise<ProxyPair[]> {
    const deploymentsDir = path.resolve(process.cwd(), 'deployments', networkName)

    let files: string[]
    try {
        files = await fs.readdir(deploymentsDir)
    } catch {
        throw new Error(`No deployments directory found for network "${networkName}": ${deploymentsDir}`)
    }

    const proxyFiles = files.filter((f) => f.endsWith(PROXY_SUFFIX))

    if (proxyFiles.length === 0) {
        throw new Error(`No proxy deployment files found in ${deploymentsDir}`)
    }

    const pairs: ProxyPair[] = []

    for (const proxyFile of proxyFiles) {
        const name = proxyFile.replace(PROXY_SUFFIX, '')
        const proxyAdminFile = `${name}${PROXY_ADMIN_SUFFIX}`

        if (!files.includes(proxyAdminFile)) {
            throw new Error(`ProxyAdmin file not found: ${path.join(deploymentsDir, proxyAdminFile)}`)
        }

        const [proxyJson, proxyAdminJson] = await Promise.all([
            fs.readFile(path.join(deploymentsDir, proxyFile), 'utf8').then((s) => JSON.parse(s) as { address: string }),
            fs
                .readFile(path.join(deploymentsDir, proxyAdminFile), 'utf8')
                .then((s) => JSON.parse(s) as { address: string }),
        ])

        pairs.push({
            name,
            proxyAddress: proxyJson.address,
            proxyAdminAddress: proxyAdminJson.address,
        })
    }

    return pairs
}

async function runTransferOwnership(args: TransferOwnershipArgs, hre: HardhatRuntimeEnvironment): Promise<void> {
    const { newOwner, gasBumpBps, execute } = args

    if (!ethers.utils.isAddress(newOwner)) {
        throw new Error(`Invalid --new-owner address: ${newOwner}`)
    }

    const checksummedOwner = ethers.utils.getAddress(newOwner)
    const networkName = hre.network.name
    const networkEid = hre.network.config.eid as number | undefined

    const signer = (await hre.ethers.getSigners())[0]
    if (!signer) {
        throw new Error('No signer available. Check LEDGER_ACCOUNT, PRIVATE_KEY, or MNEMONIC in .env')
    }

    const signerAddress = await signer.getAddress()
    const pairs = await loadProxyPairs(networkName)

    console.log(`\nNetwork:   ${networkName}`)
    console.log(`Signer:    ${signerAddress}`)
    console.log(`New owner: ${checksummedOwner}`)
    console.log(`Mode:      ${execute ? 'EXECUTE' : 'DRY RUN'}`)
    console.log(`Proxy pairs found: ${pairs.length}`)

    for (const pair of pairs) {
        console.log(`\n--- ${pair.name} ---`)
        console.log(`  Proxy:      ${pair.proxyAddress}`)
        console.log(`  ProxyAdmin: ${pair.proxyAdminAddress}`)

        const calls = [
            {
                label: 'Proxy.setDelegate',
                address: pair.proxyAddress,
                abi: OAPP_ABI,
                fn: 'setDelegate',
            },
            {
                label: 'ProxyAdmin.transferOwnership',
                address: pair.proxyAdminAddress,
                abi: TRANSFER_OWNERSHIP_ABI,
                fn: 'transferOwnership',
            },
            {
                label: 'Proxy.transferOwnership',
                address: pair.proxyAddress,
                abi: TRANSFER_OWNERSHIP_ABI,
                fn: 'transferOwnership',
            },
        ]

        for (const call of calls) {
            console.log(`  ${execute ? 'Sending' : 'Would send'}: ${call.label}(${checksummedOwner})`)

            if (!execute) continue

            const contract = new hre.ethers.Contract(call.address, call.abi, signer)

            let gasEstimate
            try {
                gasEstimate = await hre.ethers.provider.estimateGas({
                    to: call.address,
                    data: contract.interface.encodeFunctionData(call.fn, [checksummedOwner]),
                    from: signerAddress,
                })
            } catch (err) {
                const msg = err instanceof Error ? err.message : String(err)
                throw new Error(
                    `Gas estimation failed for ${call.label} — is newOwner already the owner? Error: ${msg}`
                )
            }

            const gasLimit = gasEstimate.mul(gasBumpBps).add(9_999).div(10_000)
            console.log(`    Gas limit: ${gasLimit.toString()}`)
            console.log('    Waiting for confirmation...')
            const tx = await contract[call.fn](checksummedOwner, { gasLimit })
            console.log(`    Submitted: ${tx.hash}`)
            const receipt = await tx.wait()
            console.log(`    Confirmed in block ${receipt.blockNumber}`)

            if (networkEid) {
                const explorerLink = await getBlockExplorerLink(networkEid, tx.hash)
                if (explorerLink) {
                    console.log(`    Explorer: ${explorerLink}`)
                }
            }
        }
    }

    if (!execute) {
        console.log('\nDry run complete. Re-run with --execute to broadcast these transactions.')
    }
}

task('lz:oft:transfer-ownership', 'Transfer ownership and set delegate for all OFT proxy contracts on this network')
    .addParam('newOwner', 'Address that will become owner and delegate of all proxy pairs', undefined, types.string)
    .addOptionalParam('gasBumpBps', 'Gas limit multiplier in basis points (12000 = 120%)', 12000, types.int)
    .addFlag('execute', 'Broadcast transactions; dry-run if omitted')
    .setAction(runTransferOwnership)
