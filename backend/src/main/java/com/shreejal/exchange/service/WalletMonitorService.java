package com.shreejal.exchange.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.web3j.abi.FunctionEncoder;
import org.web3j.abi.datatypes.Function;
import org.web3j.abi.datatypes.generated.Uint256;
import org.web3j.crypto.Credentials;
import org.web3j.crypto.RawTransaction;
import org.web3j.crypto.TransactionEncoder;
import org.web3j.protocol.Web3j;
import org.web3j.protocol.core.DefaultBlockParameterName;
import org.web3j.protocol.core.methods.response.EthSendTransaction;
import org.web3j.utils.Numeric;

import java.math.BigInteger;
import java.util.Collections;

@Service
public class WalletMonitorService {

    private final Web3j web3j;
    private final Credentials credentials;

    @Value("${contract.hot-wallet.address}")
    private String hotWalletAddress;

    @Value("${contract.cold-vault.address}")
    private String coldVaultAddress;

    public WalletMonitorService(Web3j web3j, Credentials credentials) {
        this.web3j = web3j;
        this.credentials = credentials;
    }

    // Runs every 5 minutes (300,000 ms)
    @Scheduled(fixedRate = 300000)
    public void checkHotWalletBalance() {
        try {
            BigInteger hotBalance = web3j.ethGetBalance(hotWalletAddress, DefaultBlockParameterName.LATEST).send().getBalance();
            BigInteger coldBalance = web3j.ethGetBalance(coldVaultAddress, DefaultBlockParameterName.LATEST).send().getBalance();

            BigInteger totalAssets = hotBalance.add(coldBalance);

            // Threshold: 10% of total assets
            BigInteger threshold = totalAssets.divide(BigInteger.TEN);

            if (hotBalance.compareTo(threshold) < 0 && totalAssets.signum() > 0) {
                BigInteger refillAmount = threshold.subtract(hotBalance);
                triggerRefillProposal(refillAmount);
            }
        } catch (Exception e) {
            System.err.println("Failed to check balances: " + e.getMessage());
        }
    }

    private void triggerRefillProposal(BigInteger refillAmount) throws Exception {
        // 1. Encode the function call: proposeHotWalletRefill(uint256)
        Function function = new Function(
                "proposeHotWalletRefill",
                Collections.singletonList(new Uint256(refillAmount)),
                Collections.emptyList()
        );
        String encodedFunction = FunctionEncoder.encode(function);

        // 2. Get nonce and gas price
        BigInteger nonce = web3j.ethGetTransactionCount(credentials.getAddress(), DefaultBlockParameterName.PENDING).send().getTransactionCount();
        BigInteger gasPrice = web3j.ethGasPrice().send().getGasPrice();

        // 3. Create the raw transaction
        RawTransaction rawTransaction = RawTransaction.createTransaction(
                nonce,
                gasPrice,
                BigInteger.valueOf(200000), // Higher gas limit for contract state changes
                coldVaultAddress,
                BigInteger.ZERO,
                encodedFunction
        );

        // 4. Sign and send
        byte[] signedMessage = TransactionEncoder.signMessage(rawTransaction, credentials);
        String hexValue = Numeric.toHexString(signedMessage);
        EthSendTransaction ethSendTransaction = web3j.ethSendRawTransaction(hexValue).send();

        if (ethSendTransaction.hasError()) {
            throw new RuntimeException("Blockchain error: " + ethSendTransaction.getError().getMessage());
        }

        // TODO: Inject your NotificationService here to alert the 5 signers
        System.out.println("ALERT: Hot wallet low! Proposed refill. Tx Hash: " + ethSendTransaction.getTransactionHash());
    }
}