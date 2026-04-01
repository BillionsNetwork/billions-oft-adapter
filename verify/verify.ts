import fs from 'fs'

import hre from 'hardhat'

async function main() {
    const folder = `./deployments/${hre.network.name}`

    const contracts = ['BillOFT', 'BillOFTAdapter']
    const contractParts = ['Implementation', 'ProxyAdmin', 'Proxy']

    for (const contractName of contracts) {
        for (const part of contractParts) {
            const filePath = `${folder}/${contractName}_${part}.json`

            if (fs.existsSync(filePath)) {
                const deployment = JSON.parse(fs.readFileSync(filePath, 'utf-8'))

                try {
                    await hre.run('verify:verify', {
                        address: deployment.address,
                        constructorArguments: deployment.args,
                        contract: `contracts/${contractName}.sol:${contractName}`,
                    })
                    console.log(`   ✅ ${contractName}_${part} verified`)
                } catch (error: any) {
                    if (error.message.toLowerCase().includes('already verified')) {
                        console.log(`   ✅ ${contractName}_${part} already verified`)
                    } else {
                        console.log(`   ❌ ${contractName}_${part} verification failed: ${error.message}`)
                    }
                }
            }
        }
    }
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error('\n❌ Verification failed:', error)
        process.exit(1)
    })
