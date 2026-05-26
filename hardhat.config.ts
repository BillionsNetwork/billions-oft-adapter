// Get the environment configuration from .env file
//
// To make use of automatic environment setup:
// - Duplicate .env.example file and name it .env
// - Fill in the environment variables
import 'dotenv/config'

import '@openzeppelin/hardhat-upgrades'
import 'hardhat-deploy'
import 'hardhat-deploy-ethers'
import 'hardhat-contract-sizer'
import '@nomiclabs/hardhat-ethers'
import '@layerzerolabs/toolbox-hardhat'
import '@nomicfoundation/hardhat-ledger'

import { HardhatUserConfig } from 'hardhat/types'

import { EndpointId } from '@layerzerolabs/lz-definitions'

import './type-extensions'
import './tasks/generateSafeTxns'
import './tasks/sendOFT'
import './tasks/sendWiring'
import './tasks/transferOwnership'

// Set your preferred authentication method
//
// If you prefer using a mnemonic, set a MNEMONIC environment variable
// to a valid mnemonic
const PRIVATE_KEY = process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : undefined
const MNEMONIC = process.env.MNEMONIC ? { mnemonic: process.env.MNEMONIC } : undefined
const LEDGER_ACCOUNT = process.env.LEDGER_ACCOUNT ? [process.env.LEDGER_ACCOUNT] : undefined

function getLedgerTimeout(envVarName: 'LEDGER_OPEN_TIMEOUT' | 'LEDGER_CONNECTION_TIMEOUT', fallbackMs: number): number {
    const rawValue = process.env[envVarName]

    if (rawValue == null) {
        return fallbackMs
    }

    const parsedValue = Number(rawValue)

    if (!Number.isFinite(parsedValue) || parsedValue < 0) {
        throw new Error(`${envVarName} must be a non-negative number. Received: ${rawValue}`)
    }

    return parsedValue
}

const LEDGER_OPEN_TIMEOUT = getLedgerTimeout('LEDGER_OPEN_TIMEOUT', 20_000)
const LEDGER_CONNECTION_TIMEOUT = getLedgerTimeout('LEDGER_CONNECTION_TIMEOUT', 20_000)
const ledgerOptions = {
    openTimeout: LEDGER_OPEN_TIMEOUT,
    connectionTimeout: LEDGER_CONNECTION_TIMEOUT,
} as unknown as { derivationFunction?: (accountNumber: number) => string }

const accounts = LEDGER_ACCOUNT
    ? {
          ledgerAccounts: LEDGER_ACCOUNT,
          ledgerOptions,
      }
    : { accounts: PRIVATE_KEY || MNEMONIC }

if (accounts == null) {
    console.warn(
        'Could not find MNEMONIC or PRIVATE_KEY environment variables. It will not be possible to execute transactions in your example.'
    )
}

const config: HardhatUserConfig = {
    paths: {
        cache: 'cache/hardhat',
    },
    solidity: {
        compilers: [
            {
                version: '0.8.27',
            },
            {
                version: '0.8.22',
                settings: {
                    optimizer: {
                        enabled: true,
                        runs: 200,
                    },
                },
            },
        ],
    },
    networks: {
        // 'optimism-sepolia': {
        //     eid: EndpointId.OPTSEP_V2_TESTNET,
        //     url: process.env.OPTIMISM_SEPOLIA_RPC_URL,
        //     ...accounts,
        // },
        // 'arbitrum-sepolia': {
        //     eid: EndpointId.ARBSEP_V2_TESTNET,
        //     url: process.env.ARBITRUM_SEPOLIA_RPC_URL,
        //     ...accounts,
        // },
        // 'polygon-amoy': {
        //     eid: EndpointId.AMOY_V2_TESTNET,
        //     url: process.env.POLYGON_AMOY_RPC_URL,
        //     ...accounts,
        // },
        // 'base-sepolia': {
        //     eid: EndpointId.BASESEP_V2_TESTNET,
        //     url: process.env.BASE_SEPOLIA_RPC_URL,
        //     ...accounts,
        // },
        // 'bnb-testnet': {
        //     eid: EndpointId.BSC_V2_TESTNET,
        //     url: process.env.BNB_TESTNET_RPC_URL,
        //     ...accounts,
        // },
        // 'mantle-sepolia': {
        //     eid: EndpointId.MANTLESEP_V2_TESTNET,
        //     url: process.env.MANTLE_SEPOLIA_RPC_URL,
        //     ...accounts,
        // },
        // 'ethereum-sepolia': {
        //     eid: EndpointId.SEPOLIA_V2_TESTNET,
        //     url: process.env.ETHEREUM_SEPOLIA_RPC_URL,
        //     ...accounts,
        //     oftAdapter: {
        //         tokenAddress: '0xB1110D231E9DD122b6E944ad73aC5255BA561adB', // Set the token address for the OFT adapter
        //     },
        // },
        'optimism-mainnet': {
            eid: EndpointId.OPTIMISM_V2_MAINNET,
            url: process.env.OPTIMISM_MAINNET_RPC_URL,
            ...accounts,
        },
        'arbitrum-mainnet': {
            eid: EndpointId.ARBITRUM_V2_MAINNET,
            url: process.env.ARBITRUM_MAINNET_RPC_URL,
            ...accounts,
        },
        'polygon-mainnet': {
            eid: EndpointId.POLYGON_V2_MAINNET,
            url: process.env.POLYGON_MAINNET_RPC_URL,
            ...accounts,
        },
        'base-mainnet': {
            eid: EndpointId.BASE_V2_MAINNET,
            url: process.env.BASE_MAINNET_RPC_URL,
            ...accounts,
        },
        'bnb-mainnet': {
            eid: EndpointId.BSC_V2_MAINNET,
            url: process.env.BNB_MAINNET_RPC_URL,
            ...accounts,
        },
        'mantle-mainnet': {
            eid: EndpointId.MANTLE_V2_MAINNET,
            url: process.env.MANTLE_MAINNET_RPC_URL,
            ...accounts,
        },
        'ethereum-mainnet': {
            eid: EndpointId.ETHEREUM_V2_MAINNET,
            url: process.env.ETHEREUM_MAINNET_RPC_URL,
            ...accounts,
            oftAdapter: {
                tokenAddress: '0xb1110919016846972056AB995054D65560D5f05E', // Set the token address for the OFT adapter
            },
        },
        hardhat: {
            // Need this for testing because TestHelperOz5.sol is exceeding the compiled contract size limit
            allowUnlimitedContractSize: true,
        },
    },
    etherscan: {
        apiKey: {
            'ethereum-sepolia': process.env.ETHERSCAN_API_KEY || '',
            'ethereum-mainnet': process.env.ETHERSCAN_API_KEY || '',
            'optimism-sepolia': process.env.ETHERSCAN_API_KEY || '',
            'optimism-mainnet': process.env.ETHERSCAN_API_KEY || '',
            'arbitrum-sepolia': process.env.ETHERSCAN_API_KEY || '',
            'arbitrum-mainnet': process.env.ETHERSCAN_API_KEY || '',
            'base-sepolia': process.env.ETHERSCAN_API_KEY || '',
            'base-mainnet': process.env.ETHERSCAN_API_KEY || '',
            'polygon-amoy': process.env.ETHERSCAN_API_KEY || '',
            'polygon-mainnet': process.env.ETHERSCAN_API_KEY || '',
            'bnb-testnet': process.env.ETHERSCAN_API_KEY || '',
            'bnb-mainnet': process.env.ETHERSCAN_API_KEY || '',
            'mantle-sepolia': process.env.ETHERSCAN_API_KEY || '',
            'mantle-mainnet': process.env.ETHERSCAN_API_KEY || '',
        },
        customChains: [
            {
                network: 'ethereum-sepolia',
                chainId: 11155111,
                urls: {
                    apiURL: 'https://api.etherscan.io/v2/api?chainid=11155111',
                    browserURL: 'https://sepolia.etherscan.io',
                },
            },
            {
                network: 'ethereum-mainnet',
                chainId: 1,
                urls: {
                    apiURL: 'https://api.etherscan.io/v2/api?chainid=1',
                    browserURL: 'https://etherscan.io',
                },
            },
            {
                network: 'optimism-sepolia',
                chainId: 11155420,
                urls: {
                    apiURL: 'https://api.etherscan.io/v2/api?chainid=11155420',
                    browserURL: 'https://sepolia.etherscan.io',
                },
            },
            {
                network: 'optimism-mainnet',
                chainId: 10,
                urls: {
                    apiURL: 'https://api.etherscan.io/v2/api?chainid=10',
                    browserURL: 'https://optimistic.etherscan.io',
                },
            },
            {
                network: 'arbitrum-sepolia',
                chainId: 421614,
                urls: {
                    apiURL: 'https://api.etherscan.io/v2/api?chainid=421614',
                    browserURL: 'https://sepolia.arbiscan.io',
                },
            },
            {
                network: 'arbitrum-mainnet',
                chainId: 42161,
                urls: {
                    apiURL: 'https://api.etherscan.io/v2/api?chainid=42161',
                    browserURL: 'https://arbiscan.io',
                },
            },
            {
                network: 'base-sepolia',
                chainId: 84532,
                urls: {
                    apiURL: 'https://api.etherscan.io/v2/api?chainid=84532',
                    browserURL: 'https://sepolia.basescan.org',
                },
            },
            {
                network: 'base-mainnet',
                chainId: 8453,
                urls: {
                    apiURL: 'https://api.etherscan.io/v2/api?chainid=8453',
                    browserURL: 'https://basescan.org',
                },
            },
            {
                network: 'bnb-testnet',
                chainId: 97,
                urls: {
                    apiURL: 'https://api.etherscan.io/v2/api?chainid=97',
                    browserURL: 'https://testnet.bscscan.com',
                },
            },
            {
                network: 'bnb-mainnet',
                chainId: 56,
                urls: {
                    apiURL: 'https://api.etherscan.io/v2/api?chainid=56',
                    browserURL: 'https://bscscan.com',
                },
            },
            {
                network: 'polygon-amoy',
                chainId: 80002,
                urls: {
                    apiURL: 'https://api.etherscan.io/v2/api?chainid=80002',
                    browserURL: 'https://amoy.polygonscan.com',
                },
            },
            {
                network: 'polygon-mainnet',
                chainId: 137,
                urls: {
                    apiURL: 'https://api.etherscan.io/v2/api?chainid=137',
                    browserURL: 'https://polygonscan.com',
                },
            },
            {
                network: 'mantle-sepolia',
                chainId: 5003,
                urls: {
                    apiURL: 'https://api.etherscan.io/v2/api?chainid=5003',
                    browserURL: 'https://sepolia.mantlescan.org',
                },
            },
            {
                network: 'mantle-mainnet',
                chainId: 5000,
                urls: {
                    apiURL: 'https://api.etherscan.io/v2/api?chainid=5000',
                    browserURL: 'https://mantlescan.org',
                },
            },
        ],
    },
    namedAccounts: {
        deployer: {
            default: 0, // wallet address of index[0], of the mnemonic in .env
        },
    },
}

export default config
