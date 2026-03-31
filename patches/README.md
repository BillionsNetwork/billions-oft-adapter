# Issue with hardhat-ledger with LayerZero packages
For supporting LayerZero packages that are working with ethers 5.x we execute a patch in postinstall through `package.json` that patches hardhat-ledger plugin
```
"postinstall": "patch-package"
```

## Patch fixes
Generate signed transaction from Ledger properly for LayerZero deployment using ethers 5.x libraries overrided by LayerZero packages
