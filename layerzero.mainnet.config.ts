import { EndpointId } from '@layerzerolabs/lz-definitions'
import { ExecutorOptionType } from '@layerzerolabs/lz-v2-utilities'
import { TwoWayConfig, generateConnectionsConfig } from '@layerzerolabs/metadata-tools'
import { OAppEnforcedOption } from '@layerzerolabs/toolbox-hardhat'

import type { OmniPointHardhat } from '@layerzerolabs/toolbox-hardhat'

/**
 *  WARNING: ONLY 1 OFTAdapter should exist for a given global mesh.
 *  The token address for the adapter should be defined in hardhat.config. This will be used in deployment.
 *
 *  for example:
 *
 *       'optimism-testnet': {
 *           eid: EndpointId.OPTSEP_V2_TESTNET,
 *           url: process.env.RPC_URL_OP_SEPOLIA || 'https://optimism-sepolia.gateway.tenderly.co',
 *           accounts,
 *         oftAdapter: {
 *             tokenAddress: '0x0', // Set the token address for the OFT adapter
 *         },
 *     },
 */

const ethContract: OmniPointHardhat = {
    eid: EndpointId.ETHEREUM_V2_MAINNET,
    contractName: 'BillOFTAdapter',
}

const baseContract: OmniPointHardhat = {
    eid: EndpointId.BASE_V2_MAINNET,
    contractName: 'BillOFT',
}

const bscContract: OmniPointHardhat = {
    eid: EndpointId.BSC_V2_MAINNET,
    contractName: 'BillOFT',
}

const polContract: OmniPointHardhat = {
    eid: EndpointId.POLYGON_V2_MAINNET,
    contractName: 'BillOFT',
}

const arbContract: OmniPointHardhat = {
    eid: EndpointId.ARBITRUM_V2_MAINNET,
    contractName: 'BillOFT',
}

const optContract: OmniPointHardhat = {
    eid: EndpointId.OPTIMISM_V2_MAINNET,
    contractName: 'BillOFT',
}

const mantContract: OmniPointHardhat = {
    eid: EndpointId.MANTLE_V2_MAINNET,
    contractName: 'BillOFT',
}

// To connect all the above chains to each other, we need the following pathways:
// Base <-> Arbitrum

// For this example's simplicity, we will use the same enforced options values for sending to all chains
// For production, you should ensure `gas` is set to the correct value through profiling the gas usage of calling OFT._lzReceive(...) on the destination chain
// To learn more, read https://docs.layerzero.network/v2/concepts/applications/oapp-standard#execution-options-and-enforced-settings
const EVM_ENFORCED_OPTIONS: OAppEnforcedOption[] = [
    {
        msgType: 1,
        optionType: ExecutorOptionType.LZ_RECEIVE,
        gas: 150000,
        value: 0,
    },
]

// Confirmations from https://layerzeroscan.com/tools/defaults?version=V2

// With the config generator, pathways declared are automatically bidirectional
// i.e. if you declare A,B there's no need to declare B,A
const pathways: TwoWayConfig[] = [
    [
        ethContract, // Chain A contract
        bscContract, // Chain B contract
        [
            ['Nethermind', 'Google'],
            [['Horizen', 'Luganodes'], 1],
        ], // [ requiredDVN[], [ optionalDVN[], threshold ] ]
        [15, 20], // [A to B confirmations, B to A confirmations]
        [EVM_ENFORCED_OPTIONS, EVM_ENFORCED_OPTIONS], // Chain B enforcedOptions, Chain A enforcedOptions
    ],
    [
        ethContract, // Chain A contract
        baseContract, // Chain B contract
        [
            ['Nethermind', 'Google'],
            [['Horizen', 'Luganodes'], 1],
        ], // [ requiredDVN[], [ optionalDVN[], threshold ] ]
        [15, 10], // [A to B confirmations, B to A confirmations]
        [EVM_ENFORCED_OPTIONS, EVM_ENFORCED_OPTIONS], // Chain B enforcedOptions, Chain A enforcedOptions
    ],
    [
        ethContract, // Chain A contract
        polContract, // Chain B contract
        [
            ['Nethermind', 'Google'],
            [['Horizen', 'Luganodes'], 1],
        ], // [ requiredDVN[], [ optionalDVN[], threshold ] ]
        [15, 120], // [A to B confirmations, B to A confirmations]
        [EVM_ENFORCED_OPTIONS, EVM_ENFORCED_OPTIONS], // Chain B enforcedOptions, Chain A enforcedOptions
    ],
    [
        ethContract, // Chain A contract
        arbContract, // Chain B contract
        [
            ['Nethermind', 'Google'],
            [['Horizen', 'Luganodes'], 1],
        ], // [ requiredDVN[], [ optionalDVN[], threshold ] ]
        [15, 20], // [A to B confirmations, B to A confirmations]
        [EVM_ENFORCED_OPTIONS, EVM_ENFORCED_OPTIONS], // Chain B enforcedOptions, Chain A enforcedOptions
    ],
    [
        ethContract, // Chain A contract
        optContract, // Chain B contract
        [
            ['Nethermind', 'Google'],
            [['Horizen', 'Luganodes'], 1],
        ], // [ requiredDVN[], [ optionalDVN[], threshold ] ]
        [15, 20], // [A to B confirmations, B to A confirmations]
        [EVM_ENFORCED_OPTIONS, EVM_ENFORCED_OPTIONS], // Chain B enforcedOptions, Chain A enforcedOptions
    ],
    [
        ethContract, // Chain A contract
        mantContract, // Chain B contract
        [
            ['Nethermind', 'Google'],
            [['Horizen', 'Luganodes'], 1],
        ], // [ requiredDVN[], [ optionalDVN[], threshold ] ]
        [15, 20], // [A to B confirmations, B to A confirmations]
        [EVM_ENFORCED_OPTIONS, EVM_ENFORCED_OPTIONS], // Chain B enforcedOptions, Chain A enforcedOptions
    ],
    [
        baseContract, // Chain A contract
        bscContract, // Chain B contract
        [
            ['Nethermind', 'Google'],
            [['Horizen', 'Luganodes'], 1],
        ], // [ requiredDVN[], [ optionalDVN[], threshold ] ]
        [10, 20], // [A to B confirmations, B to A confirmations]
        [EVM_ENFORCED_OPTIONS, EVM_ENFORCED_OPTIONS], // Chain B enforcedOptions, Chain A enforcedOptions
    ],
    [
        baseContract, // Chain A contract
        polContract, // Chain B contract
        [
            ['Nethermind', 'Google'],
            [['Horizen', 'Luganodes'], 1],
        ], // [ requiredDVN[], [ optionalDVN[], threshold ] ]
        [10, 120], // [A to B confirmations, B to A confirmations]
        [EVM_ENFORCED_OPTIONS, EVM_ENFORCED_OPTIONS], // Chain B enforcedOptions, Chain A enforcedOptions
    ],
    [
        baseContract, // Chain A contract
        arbContract, // Chain B contract
        [
            ['Nethermind', 'Google'],
            [['Horizen', 'Luganodes'], 1],
        ], // [ requiredDVN[], [ optionalDVN[], threshold ] ]
        [10, 20], // [A to B confirmations, B to A confirmations]
        [EVM_ENFORCED_OPTIONS, EVM_ENFORCED_OPTIONS], // Chain B enforcedOptions, Chain A enforcedOptions
    ],
    [
        baseContract, // Chain A contract
        optContract, // Chain B contract
        [
            ['Nethermind', 'Google'],
            [['Horizen', 'Luganodes'], 1],
        ], // [ requiredDVN[], [ optionalDVN[], threshold ] ]
        [10, 20], // [A to B confirmations, B to A confirmations]
        [EVM_ENFORCED_OPTIONS, EVM_ENFORCED_OPTIONS], // Chain B enforcedOptions, Chain A enforcedOptions
    ],
    [
        baseContract, // Chain A contract
        mantContract, // Chain B contract
        [
            ['Nethermind', 'Google'],
            [['Horizen', 'Luganodes'], 1],
        ], // [ requiredDVN[], [ optionalDVN[], threshold ] ]
        [10, 20], // [A to B confirmations, B to A confirmations]
        [EVM_ENFORCED_OPTIONS, EVM_ENFORCED_OPTIONS], // Chain B enforcedOptions, Chain A enforcedOptions
    ],
    [
        bscContract, // Chain A contract
        polContract, // Chain B contract
        [
            ['Nethermind', 'Google'],
            [['Horizen', 'Luganodes'], 1],
        ], // [ requiredDVN[], [ optionalDVN[], threshold ] ]
        [20, 120], // [A to B confirmations, B to A confirmations]
        [EVM_ENFORCED_OPTIONS, EVM_ENFORCED_OPTIONS], // Chain B enforcedOptions, Chain A enforcedOptions
    ],
    [
        bscContract, // Chain A contract
        arbContract, // Chain B contract
        [
            ['Nethermind', 'Google'],
            [['Horizen', 'Luganodes'], 1],
        ], // [ requiredDVN[], [ optionalDVN[], threshold ] ]
        [20, 20], // [A to B confirmations, B to A confirmations]
        [EVM_ENFORCED_OPTIONS, EVM_ENFORCED_OPTIONS], // Chain B enforcedOptions, Chain A enforcedOptions
    ],
    [
        bscContract, // Chain A contract
        optContract, // Chain B contract
        [
            ['Nethermind', 'Google'],
            [['Horizen', 'Luganodes'], 1],
        ], // [ requiredDVN[], [ optionalDVN[], threshold ] ]
        [20, 20], // [A to B confirmations, B to A confirmations]
        [EVM_ENFORCED_OPTIONS, EVM_ENFORCED_OPTIONS], // Chain B enforcedOptions, Chain A enforcedOptions
    ],
    [
        bscContract, // Chain A contract
        mantContract, // Chain B contract
        [
            ['Nethermind', 'Google'],
            [['Horizen', 'Luganodes'], 1],
        ], // [ requiredDVN[], [ optionalDVN[], threshold ] ]
        [20, 20], // [A to B confirmations, B to A confirmations]
        [EVM_ENFORCED_OPTIONS, EVM_ENFORCED_OPTIONS], // Chain B enforcedOptions, Chain A enforcedOptions
    ],
    [
        polContract, // Chain A contract
        arbContract, // Chain B contract
        [
            ['Nethermind', 'Google'],
            [['Horizen', 'Luganodes'], 1],
        ], // [ requiredDVN[], [ optionalDVN[], threshold ] ]
        [120, 20], // [A to B confirmations, B to A confirmations]
        [EVM_ENFORCED_OPTIONS, EVM_ENFORCED_OPTIONS], // Chain B enforcedOptions, Chain A enforcedOptions
    ],
    [
        polContract, // Chain A contract
        optContract, // Chain B contract
        [
            ['Nethermind', 'Google'],
            [['Horizen', 'Luganodes'], 1],
        ], // [ requiredDVN[], [ optionalDVN[], threshold ] ]
        [120, 20], // [A to B confirmations, B to A confirmations]
        [EVM_ENFORCED_OPTIONS, EVM_ENFORCED_OPTIONS], // Chain B enforcedOptions, Chain A enforcedOptions
    ],
    [
        polContract, // Chain A contract
        mantContract, // Chain B contract
        [
            ['Nethermind', 'Google'],
            [['Horizen', 'Luganodes'], 1],
        ], // [ requiredDVN[], [ optionalDVN[], threshold ] ]
        [120, 20], // [A to B confirmations, B to A confirmations]
        [EVM_ENFORCED_OPTIONS, EVM_ENFORCED_OPTIONS], // Chain B enforcedOptions, Chain A enforcedOptions
    ],
    [
        arbContract, // Chain A contract
        optContract, // Chain B contract
        [
            ['Nethermind', 'Google'],
            [['Horizen', 'Luganodes'], 1],
        ], // [ requiredDVN[], [ optionalDVN[], threshold ] ]
        [20, 20], // [A to B confirmations, B to A confirmations]
        [EVM_ENFORCED_OPTIONS, EVM_ENFORCED_OPTIONS], // Chain B enforcedOptions, Chain A enforcedOptions
    ],
    [
        arbContract, // Chain A contract
        mantContract, // Chain B contract
        [
            ['Nethermind', 'Google'],
            [['Horizen', 'Luganodes'], 1],
        ], // [ requiredDVN[], [ optionalDVN[], threshold ] ]
        [20, 20], // [A to B confirmations, B to A confirmations]
        [EVM_ENFORCED_OPTIONS, EVM_ENFORCED_OPTIONS], // Chain B enforcedOptions, Chain A enforcedOptions
    ],
    [
        optContract, // Chain A contract
        mantContract, // Chain B contract
        [
            ['Nethermind', 'Google'],
            [['Horizen', 'Luganodes'], 1],
        ], // [ requiredDVN[], [ optionalDVN[], threshold ] ]
        [20, 20], // [A to B confirmations, B to A confirmations]
        [EVM_ENFORCED_OPTIONS, EVM_ENFORCED_OPTIONS], // Chain B enforcedOptions, Chain A enforcedOptions
    ],
]

export default async function () {
    // Generate the connections config based on the pathways
    const connections = await generateConnectionsConfig(pathways)
    return {
        contracts: [
            { contract: ethContract },
            { contract: bscContract },
            { contract: baseContract },
            { contract: polContract },
            { contract: arbContract },
            { contract: optContract },
            { contract: mantContract },
        ],
        connections,
    }
}
