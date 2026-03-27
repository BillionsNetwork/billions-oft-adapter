// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

import { OFTTest } from "@layerzerolabs/oft-evm-upgradeable/test/OFT.t.sol";
import { BillOFTAdapter } from "../../contracts/BillOFTAdapter.sol";
import { EndpointV2Mock } from "@layerzerolabs/test-devtools-evm-foundry/contracts/mocks/EndpointV2Mock.sol";
import { BillOFT } from "../../contracts/BillOFT.sol";
import { Initializable } from "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";

contract BillOFTTest is OFTTest {
    bytes32 internal constant IMPLEMENTATION_SLOT = 0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc;

    function test_oft_implementation_initialization_disabled() public {
        BillOFT oftUpgradeable = BillOFT(
            _deployContractAndProxy(
                type(BillOFT).creationCode,
                abi.encode(address(endpoints[aEid])),
                abi.encodeWithSelector(
                    BillOFT.initialize.selector,
                    "oftUpgradeable",
                    "oftUpgradeable",
                    address(this)
                )
            )
        );

        bytes32 implementationRaw = vm.load(address(oftUpgradeable), IMPLEMENTATION_SLOT);
        address implementationAddress = address(uint160(uint256(implementationRaw)));

        BillOFT oftUpgradeableImplementation = BillOFT(implementationAddress);

        vm.expectRevert(Initializable.InvalidInitialization.selector);
        oftUpgradeableImplementation.initialize("oftUpgradeable", "oftUpgradeable", address(this));

        EndpointV2Mock endpoint = EndpointV2Mock(address(oftUpgradeable.endpoint()));
        assertEq(endpoint.delegates(address(oftUpgradeable)), address(this));
        assertEq(endpoint.delegates(implementationAddress), address(0));
    }

    function test_oft_adapter_implementation_initialization_disabled() public {
        BillOFTAdapter oftAdapter = BillOFTAdapter(
            _deployContractAndProxy(
                type(BillOFTAdapter).creationCode,
                abi.encode(address(cERC20Mock), address(endpoints[cEid])),
                abi.encodeWithSelector(BillOFTAdapter.initialize.selector, address(this))
            )
        );

        bytes32 implementationRaw = vm.load(address(oftAdapter), IMPLEMENTATION_SLOT);
        address implementationAddress = address(uint160(uint256(implementationRaw)));

        BillOFTAdapter oftAdapterImplementation = BillOFTAdapter(implementationAddress);

        vm.expectRevert(Initializable.InvalidInitialization.selector);
        oftAdapterImplementation.initialize(address(this));

        EndpointV2Mock endpoint = EndpointV2Mock(address(oftAdapter.endpoint()));
        assertEq(endpoint.delegates(address(oftAdapter)), address(this));
        assertEq(endpoint.delegates(implementationAddress), address(0));
    }
}