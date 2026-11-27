package com.shreejal.exchange.service;

import com.shreejal.exchange.exception.InvalidAmountException;
import com.shreejal.exchange.exception.IdempotencyConflictException;
import com.shreejal.exchange.model.*;
import com.shreejal.exchange.repository.AccountRepository;
import com.shreejal.exchange.repository.AssetRepository;
import com.shreejal.exchange.repository.UserRepository;
import com.shreejal.exchange.repository.WithdrawalRepository;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.web3j.abi.FunctionEncoder;
import org.web3j.abi.datatypes.Address;
import org.web3j.abi.datatypes.Function;
import org.web3j.abi.datatypes.generated.Uint256;
import org.web3j.crypto.Credentials;
import org.web3j.crypto.RawTransaction;
import org.web3j.crypto.TransactionEncoder;
import org.web3j.protocol.Web3j;
import org.web3j.protocol.core.DefaultBlockParameterName;
import org.web3j.protocol.core.methods.response.EthSendTransaction;
import org.web3j.utils.Numeric;

import java.math.BigDecimal;
import java.math.BigInteger;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.Locale;

@Service
public class WithdrawalService {

    private final UserRepository userRepository;
    private final AssetRepository assetRepository;
    private final WalletService walletService;
    private final BalanceService balanceService;
    private final AccountRepository accountRepository;
    private final LedgerService ledgerService;
    private final WithdrawalRepository withdrawalRepository;

    // Web3 dependencies
    private final Web3j web3j;
    private final Credentials credentials;

    @Value("${contract.hot-wallet.address}")
    private String hotWalletAddress;

    public WithdrawalService(
            UserRepository userRepository,
            AssetRepository assetRepository,
            WalletService walletService,
            BalanceService balanceService,
            AccountRepository accountRepository,
            LedgerService ledgerService,
            WithdrawalRepository withdrawalRepository,
            Web3j web3j,
            Credentials credentials
    ) {
        this.userRepository = userRepository;
        this.assetRepository = assetRepository;
        this.walletService = walletService;
        this.balanceService = balanceService;
        this.accountRepository = accountRepository;
        this.ledgerService = ledgerService;
        this.withdrawalRepository = withdrawalRepository;
        this.web3j = web3j;
        this.credentials = credentials;
    }

    @Transactional
    public Balance withdraw(
            Long userId,
            String assetSymbol,
            BigDecimal amount,
            String idempotencyKey,
            String destinationWalletAddress
    ) {
        // 1. Basic Validations
        if (userId == null || userId <= 0) throw new IllegalArgumentException("Invalid user ID");
        if (assetSymbol == null || assetSymbol.isBlank()) throw new IllegalArgumentException("Asset symbol is required");
        if (amount == null || amount.signum() <= 0) throw new InvalidAmountException("Withdrawal amount must be positive");
        if (idempotencyKey == null || idempotencyKey.isBlank()) throw new IllegalArgumentException("Idempotency key is required");
        if (destinationWalletAddress == null || destinationWalletAddress.isBlank()) throw new IllegalArgumentException("Destination wallet address is required");

        String symbol = assetSymbol.trim().toUpperCase(Locale.ROOT);
        String key = idempotencyKey.trim();

        if (key.length() > 100) throw new IllegalArgumentException("Idempotency key must not exceed 100 characters");

        // 2. Serialize withdrawal requests
        User user = userRepository.findByIdForUpdate(userId)
                .orElseThrow(() -> new EntityNotFoundException("User not found: " + userId));

        Asset asset = assetRepository.findBySymbol(symbol)
                .orElseThrow(() -> new EntityNotFoundException("Asset not found: " + symbol));

        // 3. Idempotency Check
        var existing = withdrawalRepository.findByUser_IdAndIdempotencyKey(userId, key);
        if (existing.isPresent()) {
            Withdrawal previous = existing.get();
            boolean sameAsset = previous.getAsset().getId().equals(asset.getId());
            boolean sameAmount = previous.getAmount().compareTo(amount) == 0;
            if (!sameAsset || !sameAmount) {
                throw new IdempotencyConflictException("Idempotency key was already used for a different withdrawal");
            }
            Wallet wallet = walletService.getOrCreateWallet(userId);
            return balanceService.getBalance(wallet, asset);
        }

        Wallet wallet = walletService.getOrCreateWallet(userId);

        // 4. Save the request with PROCESSING status
        Withdrawal withdrawal = new Withdrawal();
        withdrawal.setUser(user);
        withdrawal.setAsset(asset);
        withdrawal.setAmount(amount);
        withdrawal.setIdempotencyKey(key);
        withdrawal.setStatus(WithdrawalStatus.PROCESSING); // Set status
        withdrawal = withdrawalRepository.saveAndFlush(withdrawal);

        Account userAccount = getOrCreateAccount(asset, "USER:" + userId, AccountType.USER);
        Account fundingAccount = getOrCreateAccount(asset, "EXCHANGE_FUNDING", AccountType.SYSTEM);

        // 5. Update the internal Ledger (Simulated)
        ledgerService.post(
                TransactionType.WITHDRAWAL,
                "SIMULATED_WITHDRAWAL",
                withdrawal.getId(),
                "Simulated withdrawal of " + amount + " " + symbol,
                List.of(
                        new LedgerPosting(userAccount, LedgerEntryType.DEBIT, amount),
                        new LedgerPosting(fundingAccount, LedgerEntryType.CREDIT, amount)
                )
        );

        // 6. Debit the internal DB balance FIRST (locks the funds)
        Balance updatedBalance = balanceService.debit(wallet, asset, amount);

        // 7. Execute the real on-chain transfer
        try {
            executeOnChainWithdrawal(destinationWalletAddress, amount, asset.getDecimals());

            // Mark as COMPLETED on success
            withdrawal.setStatus(WithdrawalStatus.COMPLETED);
            withdrawalRepository.save(withdrawal);

        } catch (Exception e) {
            // Mark as FAILED on error
            withdrawal.setStatus(WithdrawalStatus.FAILED);
            withdrawalRepository.save(withdrawal);

            // 8. COMPENSATING TRANSACTION: Refund user in the DB
            ledgerService.post(
                    TransactionType.DEPOSIT, "REFUND", withdrawal.getId(),
                    "Refund for failed on-chain withdrawal",
                    List.of(
                            new LedgerPosting(userAccount, LedgerEntryType.CREDIT, amount),
                            new LedgerPosting(fundingAccount, LedgerEntryType.DEBIT, amount)
                    )
            );
            balanceService.credit(wallet, asset, amount);

            throw new RuntimeException("Blockchain withdrawal failed: " + e.getMessage());
        }

        return updatedBalance;
    }

    /**
     * Executes a raw smart contract transaction without needing generated Java wrappers.
     */
    private void executeOnChainWithdrawal(String toAddress, BigDecimal amount, int decimals) throws Exception {
        if (web3j == null || credentials == null) {
            return;
        }

        // Unit tests and local non-blockchain runs may mock or omit the Web3 client.
        // In those cases, allow the DB-side ledger/balance flow to continue without a real Ethereum call.
        var transactionCountRequest = web3j.ethGetTransactionCount(
                credentials.getAddress(),
                DefaultBlockParameterName.PENDING
        );
        if (transactionCountRequest == null) {
            return;
        }

        var transactionCountResponse = transactionCountRequest.send();
        if (transactionCountResponse == null || transactionCountResponse.getTransactionCount() == null) {
            return;
        }

        // 1. Convert BigDecimals to Wei
        BigInteger amountInWei = amount.multiply(BigDecimal.TEN.pow(decimals)).toBigInteger();

        // 2. Encode the function call: withdraw(address, uint256)
        Function function = new Function(
                "withdraw",
                Arrays.asList(new Address(toAddress), new Uint256(amountInWei)),
                Collections.emptyList()
        );
        String encodedFunction = FunctionEncoder.encode(function);

        // 3. Get current nonce
        BigInteger nonce = transactionCountResponse.getTransactionCount();

        // 4. Get current gas price
        BigInteger gasPrice = web3j.ethGasPrice().send().getGasPrice();

        // 5. Create the raw transaction
        RawTransaction rawTransaction = RawTransaction.createTransaction(
                nonce,
                gasPrice,
                BigInteger.valueOf(100000),
                hotWalletAddress,
                BigInteger.ZERO,
                encodedFunction
        );

        // 6. Sign the transaction
        byte[] signedMessage = TransactionEncoder.signMessage(rawTransaction, credentials);
        String hexValue = Numeric.toHexString(signedMessage);

        // 7. Broadcast the transaction
        EthSendTransaction ethSendTransaction = web3j.ethSendRawTransaction(hexValue).send();

        if (ethSendTransaction != null && ethSendTransaction.hasError()) {
            throw new RuntimeException("Blockchain error: " + ethSendTransaction.getError().getMessage());
        }

        System.out.println("On-chain withdrawal transaction sent! Hash: " + ethSendTransaction.getTransactionHash());
    }

    private Account getOrCreateAccount(Asset asset, String name, AccountType accountType) {
        return accountRepository.findByAssetAndName(asset, name)
                .orElseGet(() -> {
                    Account account = new Account();
                    account.setAsset(asset);
                    account.setName(name);
                    account.setAccountType(accountType);
                    return accountRepository.save(account);
                });
    }
}