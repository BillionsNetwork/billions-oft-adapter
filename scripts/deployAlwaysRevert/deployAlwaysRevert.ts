// Hardhat script
import { ethers } from 'hardhat'

async function main() {
    const AlwaysRevertFactory = await ethers.getContractFactory('AlwaysRevert')
    const alwaysRevert = await AlwaysRevertFactory.deploy()
    await alwaysRevert.deployed()
    console.log(`AlwaysRevert deployed at: ${alwaysRevert.address}`)
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error)
        process.exit(1)
    })
