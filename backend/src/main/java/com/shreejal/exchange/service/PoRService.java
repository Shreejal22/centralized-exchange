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
public class PoRService {

    private final Web3j web3j;
    private final Credentials credentials;

    @Value("${contract.po-r-registry.address}")
    private String poRRegistryAddress;

    @Value("${contract.hot-wallet.address}")
    private String hotWalletAddress;

    @Value("${contract.cold-vault.address}")
    private String coldVaultAddress;

    public PoRService(Web3j web3j, Credentials credentials) {
        this.web3j = web3j;
        this.credentials = credentials;
    }

    @Scheduled(cron = "0 0 * * * *") // Every hour
    public void publishProofOfReserves() {
        try {
            BigInteger hotBalance = web3j.ethGetBalance(hotWalletAddress, DefaultBlockParameterName.LATEST).send().getBalance();
            BigInteger coldBalance = web3j.ethGetBalance(coldVaultAddress, DefaultBlockParameterName.LATEST).send().getBalance();

            BigInteger totalAssets = hotBalance.add(coldBalance);

            // 1. Encode the function call: updateTotalAssets(uint256)
            Function function = new Function(
                    "updateTotalAssets",
                    Collections.singletonList(new Uint256(totalAssets)),
                    Collections.emptyList()
            );
            String encodedFunction = FunctionEncoder.encode(function);

            // 2. Get nonce and gas price
            BigInteger nonce = web3j.ethGetTransactionCount(credentials.getAddress(), DefaultBlockParameterName.PENDING).send().getTransactionCount();
            BigInteger gasPrice = web3j.ethGasPrice().send().getGasPrice();

            // 3. Create, sign, and send
            RawTransaction rawTransaction = RawTransaction.createTransaction(
                    nonce,
                    gasPrice,
                    BigInteger.valueOf(200000),
                    poRRegistryAddress,
                    BigInteger.ZERO,
                    encodedFunction
            );

            byte[] signedMessage = TransactionEncoder.signMessage(rawTransaction, credentials);
            String hexValue = Numeric.toHexString(signedMessage);
            EthSendTransaction ethSendTransaction = web3j.ethSendRawTransaction(hexValue).send();

            if (ethSendTransaction.hasError()) {
                throw new RuntimeException("Blockchain error: " + ethSendTransaction.getError().getMessage());
            }

            System.out.println("PoR Updated. Total Assets: " + totalAssets + " wei. Tx Hash: " + ethSendTransaction.getTransactionHash());

        } catch (Exception e) {
            System.err.println("Failed to publish PoR: " + e.getMessage());
        }
    }
}