package com.shreejal.exchange.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.shreejal.exchange.dto.por.MerkleTreeResult;
import com.shreejal.exchange.dto.por.UserProof;
import com.shreejal.exchange.model.Asset;
import com.shreejal.exchange.model.Balance;
import com.shreejal.exchange.model.User;
import com.shreejal.exchange.repository.BalanceRepository;
import com.shreejal.exchange.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.api.io.TempDir;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Sort;
import org.springframework.test.util.ReflectionTestUtils;

import java.io.File;
import java.math.BigDecimal;
import java.math.BigInteger;
import java.nio.file.Path;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class MerkleTreeServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private BalanceRepository balanceRepository;

    private ObjectMapper objectMapper;
    private MerkleTreeService merkleTreeService;

    @TempDir
    Path tempDir;

    @BeforeEach
    void setUp() {
        objectMapper = new ObjectMapper();
        merkleTreeService = new MerkleTreeService(userRepository, balanceRepository, objectMapper, null);
        File tempProofs = tempDir.resolve("proofs.json").toFile();
        ReflectionTestUtils.setField(merkleTreeService, "proofsFilePath", tempProofs.getAbsolutePath());
    }

    @Test
    void testGenerateMerkleTreeAndGetProofWithMockDbUsers() {
        User u1 = new User();
        u1.setId(1L);
        u1.setUsername("user1");

        User u2 = new User();
        u2.setId(2L);
        u2.setUsername("user2");

        User u3 = new User();
        u3.setId(3L);
        u3.setUsername("user3");

        User u4 = new User();
        u4.setId(4L);
        u4.setUsername("user4");

        when(userRepository.findAll(any(Sort.class))).thenReturn(List.of(u1, u2, u3, u4));

        Asset usdt = new Asset();
        usdt.setSymbol("USDT");

        Balance b1 = new Balance();
        b1.setAvailable(new BigDecimal("100"));
        b1.setReserved(BigDecimal.ZERO);
        b1.setAsset(usdt);
        when(balanceRepository.findByWalletUserId(1L)).thenReturn(List.of(b1));

        Balance b2 = new Balance();
        b2.setAvailable(new BigDecimal("200"));
        b2.setReserved(BigDecimal.ZERO);
        b2.setAsset(usdt);
        when(balanceRepository.findByWalletUserId(2L)).thenReturn(List.of(b2));

        Balance b3 = new Balance();
        b3.setAvailable(new BigDecimal("300"));
        b3.setReserved(BigDecimal.ZERO);
        b3.setAsset(usdt);
        when(balanceRepository.findByWalletUserId(3L)).thenReturn(List.of(b3));

        Balance b4 = new Balance();
        b4.setAvailable(new BigDecimal("400"));
        b4.setReserved(BigDecimal.ZERO);
        b4.setAsset(usdt);
        when(balanceRepository.findByWalletUserId(4L)).thenReturn(List.of(b4));

        MerkleTreeResult result = merkleTreeService.generateMerkleTree();

        assertNotNull(result);
        assertEquals("0x1a79e89a2ee32221ddff093a33ef9917be301dd75ea8c691a43b8402b67a088f", result.root().toLowerCase());
        assertEquals(BigInteger.valueOf(1000), result.totalLiabilities());
        assertEquals(BigInteger.valueOf(1000), result.totalAssets());

        // Verify retrieval of user proof
        UserProof user2Proof = merkleTreeService.getProofForUser("user2");
        assertNotNull(user2Proof);
        assertEquals("user2:200", user2Proof.getBalanceStr());
        assertFalse(user2Proof.getProof().isEmpty());
    }
}
