// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.22;

import { BillionsNetworkTokenAdapter } from "../BillionsNetworkTokenAdapter.sol";

// @dev WARNING: This is for testing purposes only
contract BillionsNetworkTokenAdapterMock is BillionsNetworkTokenAdapter {
    constructor(address _token, address _lzEndpoint, address _delegate) BillionsNetworkTokenAdapter(_token, _lzEndpoint, _delegate) {}
}
