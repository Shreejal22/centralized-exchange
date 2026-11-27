// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title ObsidianPoR
 * @dev Cryptographic Proof of Reserves Registry on Ethereum Sepolia.
 *      Stores Merkle roots of customer liabilities and audited exchange balances.
 */
contract ObsidianPoR {
    address public owner;

    // Primary State Variables
    bytes32 public latestMerkleRoot;
    uint256 public totalCustomerBalance;
    uint256 public totalExchangeBalance;
    uint256 public lastUpdated;

    // Backward-Compatibility Aliases for existing PoRRegistry interfaces
    bytes32 public latestRoot;
    uint256 public totalLiabilities;
    uint256 public totalAssets;

    // Events
    event MerkleRootUpdated(
        bytes32 indexed root,
        uint256 totalCustomerBalance,
        uint256 totalExchangeBalance,
        uint256 timestamp
    );

    event RootPublished(
        bytes32 indexed root,
        uint256 assets,
        uint256 liabilities,
        uint256 timestamp
    );

    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);

    modifier onlyOwner() {
        require(msg.sender == owner, "ObsidianPoR: caller is not the owner");
        _;
    }

    constructor() {
        owner = msg.sender;
        lastUpdated = block.timestamp;
    }

    /**
     * @notice Updates the active Merkle root and balance totals.
     * @param _root The new Merkle root of customer liability leaves
     * @param _totalCustomerBalance Sum of all verified customer balances
     * @param _totalExchangeBalance Total audited reserve balance in cold/hot vaults
     */
    function updateMerkleRoot(
        bytes32 _root,
        uint256 _totalCustomerBalance,
        uint256 _totalExchangeBalance
    ) external onlyOwner {
        latestMerkleRoot = _root;
        totalCustomerBalance = _totalCustomerBalance;
        totalExchangeBalance = _totalExchangeBalance;
        lastUpdated = block.timestamp;

        // Populate aliases for compatibility
        latestRoot = _root;
        totalLiabilities = _totalCustomerBalance;
        totalAssets = _totalExchangeBalance;

        emit MerkleRootUpdated(_root, _totalCustomerBalance, _totalExchangeBalance, block.timestamp);
        emit RootPublished(_root, _totalExchangeBalance, _totalCustomerBalance, block.timestamp);
    }

    /**
     * @notice Backward-compatible function matching existing PoRRegistry
     */
    function publishRoot(
        bytes32 _newRoot,
        uint256 _assets,
        uint256 _liabilities
    ) external onlyOwner {
        latestMerkleRoot = _newRoot;
        latestRoot = _newRoot;
        totalCustomerBalance = _liabilities;
        totalLiabilities = _liabilities;
        totalExchangeBalance = _assets;
        totalAssets = _assets;
        lastUpdated = block.timestamp;

        emit RootPublished(_newRoot, _assets, _liabilities, block.timestamp);
        emit MerkleRootUpdated(_newRoot, _liabilities, _assets, block.timestamp);
    }

    /**
     * @notice Getter returning all current PoR metrics in a single RPC call
     */
    function getPoRData()
        external
        view
        returns (
            bytes32 root,
            uint256 customerBal,
            uint256 exchangeBal,
            uint256 timestamp
        )
    {
        return (latestMerkleRoot, totalCustomerBalance, totalExchangeBalance, lastUpdated);
    }

    /**
     * @notice Returns the reserve ratio in basis points (10000 = 100.00%)
     */
    function getReserveRatio() external view returns (uint256) {
        if (totalCustomerBalance == 0) return 0;
        return (totalExchangeBalance * 10000) / totalCustomerBalance;
    }

    /**
     * @notice Transfers ownership of the contract
     */
    function transferOwnership(address newOwner) external onlyOwner {
        require(newOwner != address(0), "ObsidianPoR: new owner is zero address");
        emit OwnershipTransferred(owner, newOwner);
        owner = newOwner;
    }
}
