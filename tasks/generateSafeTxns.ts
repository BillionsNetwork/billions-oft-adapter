import fs from 'fs/promises'
import path from 'path'

import { task, types } from 'hardhat/config'

interface WiringTransaction {
    Endpoint: string
    OmniAddress: string
    Description: string
    Data: string
}

interface SafeTransaction {
    to: string
    value: string
    data: string
    contractMethod: null
    contractInputsValues: null
}

interface SafeBatch {
    version: string
    chainId: string
    createdAt: number
    meta: {
        name: string
        description: string
        txBuilderVersion: string
        createdFromSafeAddress: string
        createdFromOwnerAddress: string
        checksum: string
    }
    transactions: SafeTransaction[]
}

const ENDPOINT_NETWORK_MAP: Record<string, { networkName: string; chainId: number }> = {
    SEPOLIA_V2_TESTNET: { networkName: 'ethereum-sepolia', chainId: 11155111 },
    BSC_V2_TESTNET: { networkName: 'bnb-testnet', chainId: 97 },
    BASESEP_V2_TESTNET: { networkName: 'base-sepolia', chainId: 84532 },
    AMOY_V2_TESTNET: { networkName: 'polygon-amoy', chainId: 80002 },
    ARBSEP_V2_TESTNET: { networkName: 'arbitrum-sepolia', chainId: 421614 },
    OPTSEP_V2_TESTNET: { networkName: 'optimism-sepolia', chainId: 11155420 },
    MANTLESEP_V2_TESTNET: { networkName: 'mantle-sepolia', chainId: 5003 },
    ETHEREUM_V2_MAINNET: { networkName: 'ethereum-mainnet', chainId: 1 },
    BSC_V2_MAINNET: { networkName: 'bnb-mainnet', chainId: 56 },
    BASE_V2_MAINNET: { networkName: 'base-mainnet', chainId: 8453 },
    POLYGON_V2_MAINNET: { networkName: 'polygon-mainnet', chainId: 137 },
    ARBITRUM_V2_MAINNET: { networkName: 'arbitrum-mainnet', chainId: 42161 },
    OPTIMISM_V2_MAINNET: { networkName: 'optimism-mainnet', chainId: 10 },
    MANTLE_V2_MAINNET: { networkName: 'mantle-mainnet', chainId: 5000 },
}

task('lz:safe:generate', 'Generate Safe Transaction Builder batch files from a wiring transactions manifest')
    .addParam('input', 'Path to the wiring transactions JSON file', undefined, types.string)
    .addOptionalParam('output', 'Output directory for Safe batch files', 'safe-txns', types.string)
    .setAction(async ({ input, output }: { input: string; output: string }) => {
        const inputPath = path.resolve(input)
        const raw = await fs.readFile(inputPath, 'utf-8').catch(() => {
            throw new Error(`Could not read input file: ${inputPath}`)
        })

        const transactions: WiringTransaction[] = JSON.parse(raw)

        const grouped = new Map<string, WiringTransaction[]>()
        for (const tx of transactions) {
            const group = grouped.get(tx.Endpoint) ?? []
            group.push(tx)
            grouped.set(tx.Endpoint, group)
        }

        const createdAt = Date.now()
        let networkCount = 0

        for (const [endpoint, txs] of grouped) {
            const network = ENDPOINT_NETWORK_MAP[endpoint]
            if (!network) {
                throw new Error(`Unknown endpoint: ${endpoint}. Add it to ENDPOINT_NETWORK_MAP in tasks/generateSafeTxns.ts`)
            }

            const { networkName, chainId } = network
            const outDir = path.resolve(output, networkName)
            await fs.mkdir(outDir, { recursive: true })

            const batch: SafeBatch = {
                version: '1.0',
                chainId: String(chainId),
                createdAt,
                meta: {
                    name: 'Transactions Batch',
                    description: '',
                    txBuilderVersion: '1.16.5',
                    createdFromSafeAddress: '',
                    createdFromOwnerAddress: '',
                    checksum: '',
                },
                transactions: txs.map((tx) => ({
                    to: tx.OmniAddress,
                    value: '0',
                    data: tx.Data,
                    contractMethod: null,
                    contractInputsValues: null,
                })),
            }

            const outFile = path.join(outDir, 'safe-batch.json')
            await fs.writeFile(outFile, JSON.stringify(batch, null, 2))

            const label = `[${networkName}]`.padEnd(22)
            console.log(`${label} Writing ${txs.length} transactions → ${path.join(output, networkName, 'safe-batch.json')}`)
            networkCount++
        }

        console.log(`\nDone. Generated batch files for ${networkCount} network(s).`)
    })
