
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract ColdVault is AccessControl, ReentrancyGuard {

    // Roles
    bytes32 public constant ADMIN_ROLE =
        keccak256("ADMIN_ROLE");

    bytes32 public constant SIGNER_ROLE =
        keccak256("SIGNER_ROLE");

    // HotWallet contract address
    address public hotWalletAddress;

    // Exactly 3 approvals required
    uint256 public constant REQUIRED_SIGNATURES = 3;

    // Exactly 5 authorized signers
    uint256 public constant REQUIRED_SIGNERS = 5;

    struct RefillProposal {
        uint256 amount;
        uint256 signatures;
        bool executed;
        mapping(address => bool) hasSigned;
    }

    mapping(uint256 => RefillProposal) public proposals;

    uint256 public proposalCount;

    // Events
    event RefillProposed(
        uint256 indexed txId,
        uint256 amount
    );

    event RefillSigned(
        uint256 indexed txId,
        address indexed signer
    );

    event RefillExecuted(
        uint256 indexed txId,
        uint256 amount
    );

    // Constructor
    constructor(
        address _governance,
        address _backend,
        address[] memory _signers,
        address _hotWallet
    ) {

        require(
            _governance != address(0),
            "Invalid governance address"
        );

        require(
            _backend != address(0),
            "Invalid backend address"
        );

        require(
            _hotWallet != address(0),
            "Invalid HotWallet address"
        );

        require(
            _signers.length == REQUIRED_SIGNERS,
            "Exactly 5 signers required"
        );

        // Governance controls permissions
        _grantRole(
            DEFAULT_ADMIN_ROLE,
            _governance
        );

        // Backend can only propose refills
        _grantRole(
            ADMIN_ROLE,
            _backend
        );

        // Validate and authorize five distinct signers
        for (uint256 i = 0; i < _signers.length; i++) {

            require(
                _signers[i] != address(0),
                "Invalid signer address"
            );

            // Prevent duplicate signer addresses
            for (uint256 j = 0; j < i; j++) {

                require(
                    _signers[i] != _signers[j],
                    "Duplicate signer address"
                );
            }

            _grantRole(
                SIGNER_ROLE,
                _signers[i]
            );
        }

        hotWalletAddress = _hotWallet;
    }

    // 1. Backend proposes a refill
    function proposeHotWalletRefill(
        uint256 _amount
    )
        external
        onlyRole(ADMIN_ROLE)
    {
        require(
            _amount > 0,
            "Amount must be greater than zero"
        );

        proposalCount++;

        proposals[proposalCount].amount = _amount;

        emit RefillProposed(
            proposalCount,
            _amount
        );
    }

    // 2. Authorized signers approve a proposal
    function signTransaction(
        uint256 _txId
    )
        external
        onlyRole(SIGNER_ROLE)
    {
        RefillProposal storage proposal = proposals[_txId];

        // Ensure proposal exists
        require(
            proposal.amount > 0,
            "Proposal does not exist"
        );

        // Prevent signing executed proposals
        require(
            !proposal.executed,
            "Already executed"
        );

        // Prevent duplicate signatures
        require(
            !proposal.hasSigned[msg.sender],
            "Already signed"
        );

        // Record signature
        proposal.hasSigned[msg.sender] = true;

        proposal.signatures++;

        emit RefillSigned(
            _txId,
            msg.sender
        );
    }

    // 3. Execute refill after collecting 3 signatures
    function executeRefill(
        uint256 _txId
    )
        external
        nonReentrant
    {
        RefillProposal storage proposal = proposals[_txId];

        require(
            proposal.amount > 0,
            "Proposal does not exist"
        );

        require(
            !proposal.executed,
            "Already executed"
        );

        require(
            proposal.signatures >= REQUIRED_SIGNATURES,
            "Not enough signatures"
        );

        require(
            address(this).balance >= proposal.amount,
            "Insufficient Vault balance"
        );

        // Mark executed before external call
        proposal.executed = true;

        // Transfer ETH to HotWallet
        (bool success, ) = payable(hotWalletAddress).call{
            value: proposal.amount
        }("");

        require(
            success,
            "Transfer to HotWallet failed"
        );

        emit RefillExecuted(
            _txId,
            proposal.amount
        );
    }

    // Receive ETH deposits
    receive() external payable {}
}
