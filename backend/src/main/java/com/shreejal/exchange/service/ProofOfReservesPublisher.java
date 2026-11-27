package com.shreejal.exchange.service;

import com.shreejal.exchange.contract.PoRRegistry;
import com.shreejal.exchange.dto.por.MerkleTreeResult;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.web3j.crypto.Credentials;
import org.web3j.protocol.Web3j;
import org.web3j.protocol.core.methods.response.TransactionReceipt;
import org.web3j.tx.gas.ContractGasProvider;
import org.web3j.tx.gas.DefaultGasProvider;
import org.web3j.utils.Numeric;

@Slf4j
@Component
public class ProofOfReservesPublisher {

    private final MerkleTreeService merkleTreeService;
    private final Web3j web3j;
    private final Credentials credentials;
    private final String contractAddress;

    public ProofOfReservesPublisher(
            MerkleTreeService merkleTreeService,
            Web3j web3j,
            Credentials credentials,
            @Value("${web3.contract-address}") String contractAddress
    ) {
        this.merkleTreeService = merkleTreeService;
        this.web3j = web3j;
        this.credentials = credentials;
        this.contractAddress = contractAddress;
    }

    /**
     * Daily scheduled task running at midnight: cron = "0 0 0 * * *"
     */
    @Scheduled(cron = "0 0 0 * * *")
    public void publishProofOfReserves() {
        log.info("Starting scheduled Proof of Reserves publishing to blockchain...");
        try {
            // 1. Generate new Merkle Root, totalAssets, and totalLiabilities
            MerkleTreeResult result = merkleTreeService.generateMerkleTree();
            log.info("New Root: {}", result.root());
            log.info("Total Assets: {}, Total Liabilities: {}", result.totalAssets(), result.totalLiabilities());

            // 2. Load contract wrapper
            ContractGasProvider gasProvider = new DefaultGasProvider();
            PoRRegistry contract = PoRRegistry.load(contractAddress, web3j, credentials, gasProvider);

            // 3. Send transaction to publishRoot and wait for receipt
            log.info("Sending transaction to publishRoot on contract {}...", contractAddress);
            byte[] rootBytes = Numeric.hexStringToByteArray(result.root());
            TransactionReceipt receipt = contract.publishRoot(
                    rootBytes,
                    result.totalAssets(),
                    result.totalLiabilities()
            ).send();

            log.info("✅ Proof of Reserves successfully published on-chain!");
            log.info("Transaction Hash: {}", receipt.getTransactionHash());
            log.info("Block Number: {}", receipt.getBlockNumber());
            log.info("Gas Used: {}", receipt.getGasUsed());

        } catch (Exception e) {
            log.error("❌ Failed to publish Proof of Reserves to blockchain: {}", e.getMessage(), e);
        }
    }
}
