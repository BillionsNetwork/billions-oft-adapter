// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.22;

import { BillOFTAdapter } from "../BillOFTAdapter.sol";

// @dev WARNING: This is for testing purposes only
contract BillOFTAdapterMock is BillOFTAdapter {
    constructor(address _token, address _lzEndpoint) BillOFTAdapter(_token, _lzEndpoint) {}
}
