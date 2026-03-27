import { SignerWithAddress } from '@nomiclabs/hardhat-ethers/signers'
import { expect } from 'chai'
import { Contract, ContractFactory } from 'ethers'
import { deployments, ethers, upgrades } from 'hardhat'

describe('BillOFT Test', () => {
    // Constant representing a mock Endpoint ID for testing purposes
    const eidA = 1
    const eidB = 2
    // Declaration of variables to be used in the test suite
    let BillOFT: ContractFactory
    let EndpointV2Mock: ContractFactory
    let ownerA: SignerWithAddress
    let ownerB: SignerWithAddress
    let endpointOwner: SignerWithAddress
    let billOFTA: Contract
    let billOFTB: Contract
    let mockEndpointV2A: Contract
    let mockEndpointV2B: Contract

    before(async function () {
        BillOFT = await ethers.getContractFactory('BillOFT')

        // Fetching the first three signers (accounts) from Hardhat's local Ethereum network
        const signers = await ethers.getSigners()

        ;[ownerA, ownerB, endpointOwner] = signers

        // The EndpointV2Mock contract comes from @layerzerolabs/test-devtools-evm-hardhat package
        // and its artifacts are connected as external artifacts to this project
        //
        // Unfortunately, hardhat itself does not yet provide a way of connecting external artifacts,
        // so we rely on hardhat-deploy to create a ContractFactory for EndpointV2Mock
        //
        // See https://github.com/NomicFoundation/hardhat/issues/1040
        const EndpointV2MockArtifact = await deployments.getArtifact('EndpointV2Mock')
        EndpointV2Mock = new ContractFactory(EndpointV2MockArtifact.abi, EndpointV2MockArtifact.bytecode, endpointOwner)
    })

    // beforeEach hook for setup that runs before each test in the block
    beforeEach(async function () {
        // Deploying a mock LZEndpoint with the given Endpoint ID
        mockEndpointV2A = await EndpointV2Mock.deploy(eidA)
        mockEndpointV2B = await EndpointV2Mock.deploy(eidB)

        // Deploying two instances of BillOFT contract with different identifiers and linking them to the mock LZEndpoint
        billOFTA = await BillOFT.deploy(mockEndpointV2A.address)
        billOFTB = await BillOFT.deploy(mockEndpointV2B.address)

        // Setting destination endpoints in the LZEndpoint mock for each BillOFT instance
        await mockEndpointV2A.setDestLzEndpoint(billOFTB.address, mockEndpointV2B.address)
        await mockEndpointV2B.setDestLzEndpoint(billOFTA.address, mockEndpointV2A.address)
    })

    it('should upgrade', async () => {
        // Deploying the upgradeable contract
        const BillOFT = await ethers.getContractFactory('BillOFT')
        const billOFT = await upgrades.deployProxy(BillOFT, ['Billions Network Token', 'BILL', ownerA.address], {
            initializer: 'initialize',
            constructorArgs: [mockEndpointV2A.address],
            unsafeAllow: ['constructor', 'state-variable-immutable', 'missing-initializer-call'],
        })
        const billOFTImpl = (await upgrades.admin.getInstance(ownerA)).functions.getProxyImplementation(billOFT.address)

        // Upgrade the contract to the mock, so it has a "mint" function
        const BillOFTMock = await ethers.getContractFactory('BillOFTMock')
        const billOFTMock = await upgrades.upgradeProxy(billOFT.address, BillOFTMock, {
            constructorArgs: [mockEndpointV2A.address],
            unsafeAllow: ['constructor', 'state-variable-immutable', 'missing-initializer-call', 'missing-initializer'],
        })

        // Ensure the proxy remains constant after the upgrade
        expect(billOFT.address).to.equal(billOFTMock.address)
        const billOFTMockImpl = (await upgrades.admin.getInstance(ownerA)).functions.getProxyImplementation(
            billOFTMock.address
        )
        // ensure the implementation address changed
        expect(billOFTImpl).to.not.equal(billOFTMockImpl)
        const [intialBalance] = await billOFTMock.functions.balanceOf(ownerA.address)
        // ensure we can mint now
        await (await billOFTMock.functions.mint(ownerA.address, 100)).wait()
        const [finalBalance] = await billOFTMock.functions.balanceOf(ownerA.address)
        expect(finalBalance.toNumber()).to.equal(intialBalance.add(100).toNumber())

        // Downgrade the contract to remove mint
        const billOFTUpgradeableAgain = await upgrades.upgradeProxy(billOFTMock.address, BillOFT, {
            constructorArgs: [mockEndpointV2A.address],
            unsafeAllow: ['constructor', 'state-variable-immutable', 'missing-initializer-call', 'missing-initializer'],
        })
        // Ensure the proxy remains constant after the upgrade
        expect(billOFTMock.address).to.equal(billOFTUpgradeableAgain.address)
        // Ensure that the tokens don't disappear into thin air
        const [postUpgradeBalance] = await billOFTUpgradeableAgain.functions.balanceOf(ownerA.address)
        expect(postUpgradeBalance.toNumber()).to.equal(finalBalance.toNumber())
    })
})
