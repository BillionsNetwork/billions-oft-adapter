// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.22;

import { BillOFT } from "../BillOFT.sol";

// @dev WARNING: This is for testing purposes only
contract BillOFTMock is BillOFT {
    constructor(address _lzEndpoint) BillOFT(_lzEndpoint) {}

    function mint(address _to, uint256 _amount) public {
        _mint(_to, _amount);
    }
}