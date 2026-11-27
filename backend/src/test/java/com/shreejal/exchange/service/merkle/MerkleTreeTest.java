package com.shreejal.exchange.service.merkle;

import com.shreejal.exchange.dto.por.ProofItem;
import org.junit.jupiter.api.Test;
import org.web3j.crypto.Hash;
import org.web3j.utils.Numeric;

import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;

class MerkleTreeTest {

    @Test
    void testMerkleTreeMatchesNodeJsVectorsAndVerifies() {
        List<String> balances = List.of("user1:100", "user2:200", "user3:300", "user4:400");
        List<byte[]> leaves = new ArrayList<>();
        for (String b : balances) {
            leaves.add(Hash.sha3(b.getBytes(StandardCharsets.UTF_8)));
        }

        MerkleTree tree = new MerkleTree(leaves, true);

        String expectedRoot = "0x1a79e89a2ee32221ddff093a33ef9917be301dd75ea8c691a43b8402b67a088f";
        assertEquals(expectedRoot.toLowerCase(), tree.getHexRoot().toLowerCase());

        // Verify each leaf using the exact frontend logic from verify.html
        for (int i = 0; i < balances.size(); i++) {
            String balanceStr = balances.get(i);
            List<ProofItem> proof = tree.getProof(i);

            byte[] currentHash = Hash.sha3(balanceStr.getBytes(StandardCharsets.UTF_8));

            for (ProofItem p : proof) {
                List<Integer> byteList = p.getData().getData();
                byte[] sibling = new byte[byteList.size()];
                for (int j = 0; j < byteList.size(); j++) {
                    sibling[j] = byteList.get(j).byteValue();
                }

                byte[] combined;
                if ("left".equals(p.getPosition())) {
                    combined = MerkleTree.concat(sibling, currentHash);
                } else {
                    combined = MerkleTree.concat(currentHash, sibling);
                }
                currentHash = Hash.sha3(combined);
            }

            assertEquals(expectedRoot.toLowerCase(), Numeric.toHexString(currentHash).toLowerCase(),
                    "Proof verification failed for leaf " + balanceStr);
        }
    }
}
