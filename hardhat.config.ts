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
import './tasks/sendOFT'

// Set your preferred authentication method
//
// If you prefer using a mnemonic, set a MNEMONIC environment variable
// to a valid mnemonic
const PRIVATE_KEY = process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : undefined
const MNEMONIC = process.env.MNEMONIC ? { mnemonic: process.env.MNEMONIC } : undefined
const LEDGER_ACCOUNT = process.env.LEDGER_ACCOUNT ? [process.env.LEDGER_ACCOUNT] : undefined

const accounts = LEDGER_ACCOUNT ? { ledgerAccounts: LEDGER_ACCOUNT } : { accounts: PRIVATE_KEY || MNEMONIC }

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
        'optimism-sepolia': {
            eid: EndpointId.OPTSEP_V2_TESTNET,
            url: process.env.OPTIMISM_SEPOLIA_RPC_URL,
            ...accounts,
        },
        'arbitrum-sepolia': {
            eid: EndpointId.ARBSEP_V2_TESTNET,
            url: process.env.ARBITRUM_SEPOLIA_RPC_URL,
            ...accounts,
        },
        'polygon-amoy': {
            eid: EndpointId.AMOY_V2_TESTNET,
            url: process.env.POLYGON_AMOY_RPC_URL,
            ...accounts,
        },
        'base-sepolia': {
            eid: EndpointId.BASESEP_V2_TESTNET,
            url: process.env.BASE_SEPOLIA_RPC_URL,
            ...accounts,
        },
        'bnb-testnet': {
            eid: EndpointId.BSC_V2_TESTNET,
            url: process.env.BNB_TESTNET_RPC_URL,
            ...accounts,
        },
        'ethereum-sepolia': {
            eid: EndpointId.SEPOLIA_V2_TESTNET,
            url: process.env.ETHEREUM_SEPOLIA_RPC_URL,
            ...accounts,
            oftAdapter: {
                tokenAddress: '0xB1110D231E9DD122b6E944ad73aC5255BA561adB', // Set the token address for the OFT adapter
            },
        },
        // 'optimism-mainnet': {
        //     eid: EndpointId.OPTIMISM_V2_MAINNET,
        //     url: process.env.OPTIMISM_MAINNET_RPC_URL,
        //     ...accounts,
        // },
        // 'arbitrum-mainnet': {
        //     eid: EndpointId.ARBITRUM_V2_MAINNET,
        //     url: process.env.ARBITRUM_MAINNET_RPC_URL,
        //     ...accounts,
        // },
        // 'polygon-mainnet': {
        //     eid: EndpointId.POLYGON_V2_MAINNET,
        //     url: process.env.POLYGON_MAINNET_RPC_URL,
        //     ...accounts,
        // },
        // 'base-mainnet': {
        //     eid: EndpointId.BASE_V2_MAINNET,
        //     url: process.env.BASE_MAINNET_RPC_URL,
        //     ...accounts,
        // },
        // 'bnb-mainnet': {
        //     eid: EndpointId.BSC_V2_MAINNET,
        //     url: process.env.BNB_MAINNET_RPC_URL,
        //     ...accounts,
        // },
        // 'ethereum-mainnet': {
        //     eid: EndpointId.ETHEREUM_V2_MAINNET,
        //     url: process.env.ETHEREUM_MAINNET_RPC_URL,
        //     ...accounts,
        //     oftAdapter: {
        //         tokenAddress: '0xB1110D231E9DD122b6E944ad73aC5255BA561adB', // Set the token address for the OFT adapter
        //     },
        // },
        hardhat: {
            // Need this for testing because TestHelperOz5.sol is exceeding the compiled contract size limit
            allowUnlimitedContractSize: true,
        },
    },
    namedAccounts: {
        deployer: {
            default: 0, // wallet address of index[0], of the mnemonic in .env
        },
    },
}

export default config
