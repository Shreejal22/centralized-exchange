package com.shreejal.exchange.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.shreejal.exchange.dto.por.MerkleTreeResult;
import com.shreejal.exchange.dto.por.ProofItem;
import com.shreejal.exchange.dto.por.UserProof;
import com.shreejal.exchange.model.Balance;
import com.shreejal.exchange.model.User;
import com.shreejal.exchange.repository.BalanceRepository;
import com.shreejal.exchange.repository.UserRepository;
import com.shreejal.exchange.service.merkle.MerkleTree;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Sort;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;
import org.web3j.crypto.Hash;

import java.io.File;
import java.io.IOException;
import java.math.BigDecimal;
import java.math.BigInteger;
import java.nio.charset.StandardCharsets;
import java.util.*;

@Slf4j
@Service
public class MerkleTreeService {

    private final UserRepository userRepository;
    private final BalanceRepository balanceRepository;
    private final ObjectMapper objectMapper;
    private final StringRedisTemplate redisTemplate;

    @Value("${por.proofs-path:proofs.json}")
    private String proofsFilePath;

    public MerkleTreeService(UserRepository userRepository,
                             BalanceRepository balanceRepository,
                             ObjectMapper objectMapper,
                             StringRedisTemplate redisTemplate) {
        this.userRepository = userRepository;
        this.balanceRepository = balanceRepository;
        this.objectMapper = objectMapper;
        this.redisTemplate = redisTemplate;
    }

    public record UserBalanceRecord(String userId, BigDecimal balance) {}

    /**
     * Replicates Node.js generateMerkleTree():
     * 1. Fetches user balances from PostgreSQL via UserRepository.
     * 2. Hashes balances using keccak256 (Web3j).
     * 3. Builds a Merkle Tree with sortPairs: true (Ethereum standard).
     * 4. Saves proofs to proofs.json and Redis.
     * 5. Calculates totalLiabilities and totalAssets.
     * 6. Returns MerkleTreeResult.
     */
    public synchronized MerkleTreeResult generateMerkleTree() {
        log.info("Starting Merkle Tree generation from database...");

        // 1. Fetch balances from DB
        List<UserBalanceRecord> userBalances = fetchUserBalances();
        log.info("Fetched {} user balance records", userBalances.size());

        List<String> balances = new ArrayList<>();
        BigDecimal sumLiabilities = BigDecimal.ZERO;

        for (UserBalanceRecord record : userBalances) {
            String balStr = record.userId() + ":" + formatBalance(record.balance());
            balances.add(balStr);
            sumLiabilities = sumLiabilities.add(record.balance());
        }

        // 2. Create keccak256 leaves
        List<byte[]> leaves = new ArrayList<>();
        for (String b : balances) {
            leaves.add(Hash.sha3(b.getBytes(StandardCharsets.UTF_8)));
        }

        // 3. Build Merkle Tree with sortPairs: true
        MerkleTree tree = new MerkleTree(leaves, true);
        byte[] rootBytes = tree.getRoot();
        String rootHex = tree.getHexRoot();

        // 4. Generate and collect proofs
        Map<String, UserProof> allProofs = new LinkedHashMap<>();
        for (int i = 0; i < balances.size(); i++) {
            String balanceStr = balances.get(i);
            String userId = userBalances.get(i).userId();
            List<ProofItem> proof = tree.getProof(i);

            allProofs.put(userId, new UserProof(balanceStr, proof));
        }

        // Save proofs to local file and Redis
        saveProofsToFile(allProofs);
        cacheProofsInRedis(allProofs);

        // 5. Calculate totals
        BigInteger totalLiabilities = sumLiabilities.toBigInteger();
        // Mock totalAssets as 1000 or equal to liabilities if liabilities exceed 1000
        BigInteger totalAssets = totalLiabilities.compareTo(BigInteger.valueOf(1000)) <= 0
                ? BigInteger.valueOf(1000)
                : totalLiabilities;

        log.info("Merkle Tree successfully generated! Root: {}, Assets: {}, Liabilities: {}",
                rootHex, totalAssets, totalLiabilities);

        return new MerkleTreeResult(rootHex, rootBytes, totalAssets, totalLiabilities);
    }

    public UserProof getProofForUser(String userId) {
        if (userId == null || userId.isBlank()) {
            return null;
        }

        // 1. Try Redis cache first
        if (redisTemplate != null) {
            try {
                String cachedJson = redisTemplate.opsForValue().get("por:proof:" + userId);
                if (cachedJson != null && !cachedJson.isBlank()) {
                    return objectMapper.readValue(cachedJson, UserProof.class);
                }
            } catch (Exception e) {
                log.warn("Redis read error for user {}: {}", userId, e.getMessage());
            }
        }

        // 2. Try loading from proofs.json file
        Map<String, UserProof> proofs = loadProofsFromFile();
        if (proofs != null && proofs.containsKey(userId)) {
            return proofs.get(userId);
        }

        // 3. If file not found or empty, generate once and check again
        if (proofs == null || proofs.isEmpty()) {
            log.info("Proofs snapshot missing. Generating now...");
            generateMerkleTree();
            proofs = loadProofsFromFile();
            if (proofs != null) {
                return proofs.get(userId);
            }
        }

        return null;
    }

    public List<UserBalanceRecord> fetchUserBalances() {
        List<User> users = userRepository.findAll(Sort.by("username"));
        List<UserBalanceRecord> list = new ArrayList<>();

        for (User user : users) {
            List<Balance> balances = balanceRepository.findByWalletUserId(user.getId());
            BigDecimal userTotal = BigDecimal.ZERO;
            if (balances != null && !balances.isEmpty()) {
                for (Balance b : balances) {
                    BigDecimal avail = b.getAvailable() != null ? b.getAvailable() : BigDecimal.ZERO;
                    BigDecimal reserved = b.getReserved() != null ? b.getReserved() : BigDecimal.ZERO;
                    userTotal = userTotal.add(avail).add(reserved);
                }
            }
            list.add(new UserBalanceRecord(user.getUsername(), userTotal));
        }

        // Fallback for clean environments where test data is not yet inserted
        if (list.isEmpty()) {
            log.warn("No users found in database. Using default test user dataset (user1..user4)");
            list.add(new UserBalanceRecord("user1", new BigDecimal("100")));
            list.add(new UserBalanceRecord("user2", new BigDecimal("200")));
            list.add(new UserBalanceRecord("user3", new BigDecimal("300")));
            list.add(new UserBalanceRecord("user4", new BigDecimal("400")));
        }

        return list;
    }

    private String formatBalance(BigDecimal balance) {
        if (balance == null || balance.compareTo(BigDecimal.ZERO) == 0) {
            return "0";
        }
        return balance.stripTrailingZeros().toPlainString();
    }

    private void saveProofsToFile(Map<String, UserProof> proofs) {
        try {
            File targetFile = resolveProofsFile();
            if (targetFile.getParentFile() != null && !targetFile.getParentFile().exists()) {
                targetFile.getParentFile().mkdirs();
            }
            objectMapper.writerWithDefaultPrettyPrinter().writeValue(targetFile, proofs);
            log.info("Proofs saved to {}", targetFile.getAbsolutePath());
        } catch (IOException e) {
            log.error("Failed to write proofs to file {}: {}", proofsFilePath, e.getMessage(), e);
        }
    }

    private Map<String, UserProof> loadProofsFromFile() {
        File file = resolveProofsFile();
        if (!file.exists()) {
            return null;
        }
        try {
            return objectMapper.readValue(file, new TypeReference<Map<String, UserProof>>() {});
        } catch (IOException e) {
            log.error("Failed to read proofs file {}: {}", file.getAbsolutePath(), e.getMessage());
            return null;
        }
    }

    private File resolveProofsFile() {
        File primary = new File(proofsFilePath);
        if (primary.exists()) {
            return primary;
        }
        File backendFile = new File("backend/proofs.json");
        if (backendFile.exists()) {
            return backendFile;
        }
        File rootFile = new File("proofs.json");
        if (rootFile.exists()) {
            return rootFile;
        }
        return primary;
    }

    private void cacheProofsInRedis(Map<String, UserProof> proofs) {
        if (redisTemplate == null) {
            return;
        }
        try {
            for (Map.Entry<String, UserProof> entry : proofs.entrySet()) {
                String json = objectMapper.writeValueAsString(entry.getValue());
                redisTemplate.opsForValue().set("por:proof:" + entry.getKey(), json);
            }
            redisTemplate.opsForValue().set("por:proofs", objectMapper.writeValueAsString(proofs));
            log.info("Cached {} proofs in Redis", proofs.size());
        } catch (Exception e) {
            log.warn("Redis caching failed (non-critical): {}", e.getMessage());
        }
    }
}
