package com.shreejal.exchange.service;

import com.shreejal.exchange.dto.por.MerkleTreeResult;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.web3j.crypto.Credentials;
import org.web3j.crypto.ECKeyPair;
import org.web3j.protocol.Web3j;

import java.math.BigInteger;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ProofOfReservesPublisherTest {

    @Mock
    private MerkleTreeService merkleTreeService;

    @Mock
    private Web3j web3j;

    private Credentials credentials;
    private ProofOfReservesPublisher publisher;

    @BeforeEach
    void setUp() {
        credentials = Credentials.create(ECKeyPair.create(BigInteger.ONE));
        publisher = new ProofOfReservesPublisher(
                merkleTreeService,
                web3j,
                credentials,
                "0xA7b616C9B6F8D9809A661D57dE66eb11c121C770"
        );
    }

    @Test
    void testPublishProofOfReservesHandlesExceptionGracefully() {
        when(merkleTreeService.generateMerkleTree()).thenReturn(new MerkleTreeResult(
                "0x1a79e89a2ee32221ddff093a33ef9917be301dd75ea8c691a43b8402b67a088f",
                new byte[32],
                BigInteger.valueOf(1000),
                BigInteger.valueOf(1000)
        ));

        // When publisher executes against mocked web3j that throws, it should log and not throw
        assertDoesNotThrow(() -> publisher.publishProofOfReserves());
        verify(merkleTreeService, times(1)).generateMerkleTree();
    }
}
