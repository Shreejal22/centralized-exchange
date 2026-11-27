// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";

contract PoRRegistry is Ownable {
    bytes32 public latestRoot;
    uint256 public totalAssets;
    uint256 public totalLiabilities;

    event RootPublished(bytes32 indexed root, uint256 assets, uint256 liabilities, uint256 timestamp);

    constructor(address initialOwner) Ownable(initialOwner) {}

    function publishRoot(bytes32 _newRoot, uint256 _assets, uint256 _liabilities) external onlyOwner {
        latestRoot = _newRoot;
        totalAssets = _assets;
        totalLiabilities = _liabilities;
        emit RootPublished(_newRoot, _assets, _liabilities, block.timestamp);
    }
}
