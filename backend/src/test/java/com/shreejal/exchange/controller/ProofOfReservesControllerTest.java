package com.shreejal.exchange.controller;

import com.shreejal.exchange.dto.por.ProofItem;
import com.shreejal.exchange.dto.por.UserProof;
import com.shreejal.exchange.service.MerkleTreeService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class ProofOfReservesControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private MerkleTreeService merkleTreeService;

    @Test
    void testGetProofSuccess() throws Exception {
        UserProof mockProof = new UserProof("user2:200", List.of(
                new ProofItem("left", new ProofItem.BufferData("Buffer", List.of(1, 2, 3)))
        ));

        when(merkleTreeService.getProofForUser("user2")).thenReturn(mockProof);

        mockMvc.perform(get("/api/get-proof").param("user", "user2"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user").value("user2"))
                .andExpect(jsonPath("$.proof.balanceStr").value("user2:200"))
                .andExpect(jsonPath("$.proof.proof[0].position").value("left"))
                .andExpect(jsonPath("$.proof.proof[0].data.data[0]").value(1));
    }

    @Test
    void testGetProofMissingUser() throws Exception {
        mockMvc.perform(get("/api/get-proof"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("Please provide a user ID"));
    }

    @Test
    void testGetProofUserNotFound() throws Exception {
        when(merkleTreeService.getProofForUser("unknown")).thenReturn(null);

        mockMvc.perform(get("/api/get-proof").param("user", "unknown"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("User not found in the latest snapshot"));
    }

    @Test
    void testGetSolvencySummary() throws Exception {
        when(merkleTreeService.generateMerkleTree()).thenReturn(new com.shreejal.exchange.dto.por.MerkleTreeResult(
                "0x1234567890abcdef",
                new byte[0],
                java.math.BigInteger.valueOf(1000),
                java.math.BigInteger.valueOf(900)
        ));

        mockMvc.perform(get("/api/por/summary"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.root").value("0x1234567890abcdef"))
                .andExpect(jsonPath("$.isSolvent").value(true));
    }
}
