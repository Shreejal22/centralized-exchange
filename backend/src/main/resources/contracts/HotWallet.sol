
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract HotWallet is Ownable, ReentrancyGuard {

    event WithdrawalProcessed(
        address indexed to,
        uint256 amount
    );

    constructor(address initialOwner)
        Ownable(initialOwner)
    {}

    // Backend processes customer withdrawals
    function withdraw(
        address payable _to,
        uint256 _amount
    )
        external
        onlyOwner
        nonReentrant
    {
        // Validate recipient
        require(
            _to != address(0),
            "Invalid recipient"
        );

        // Validate amount
        require(
            _amount > 0,
            "Amount must be greater than zero"
        );

        // Check available ETH
        require(
            address(this).balance >= _amount,
            "Insufficient HotWallet balance"
        );

        // Transfer ETH to customer
        (bool success, ) = _to.call{
            value: _amount
        }("");

        require(
            success,
            "Transfer failed"
        );

        // Record successful withdrawal
        emit WithdrawalProcessed(
            _to,
            _amount
        );
    }

    // Accept ETH from ColdVault or other funding sources
    receive() external payable {}
}
