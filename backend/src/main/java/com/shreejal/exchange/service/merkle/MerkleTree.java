package com.shreejal.exchange.service.merkle;

import com.shreejal.exchange.dto.por.ProofItem;
import org.web3j.crypto.Hash;
import org.web3j.utils.Numeric;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

public class MerkleTree {

    private final List<byte[]> leaves;
    private final List<List<byte[]>> layers;
    private final boolean sortPairs;

    public MerkleTree(List<byte[]> leaves, boolean sortPairs) {
        this.leaves = new ArrayList<>(leaves);
        this.sortPairs = sortPairs;
        this.layers = new ArrayList<>();
        buildTree();
    }

    private void buildTree() {
        if (leaves.isEmpty()) {
            layers.add(List.of(new byte[32]));
            return;
        }

        layers.add(new ArrayList<>(leaves));

        while (layers.get(layers.size() - 1).size() > 1) {
            List<byte[]> currentLayer = layers.get(layers.size() - 1);
            List<byte[]> nextLayer = new ArrayList<>();

            for (int i = 0; i < currentLayer.size(); i += 2) {
                if (i + 1 == currentLayer.size()) {
                    // Non-Bitcoin tree: carry odd node forward
                    nextLayer.add(currentLayer.get(i));
                } else {
                    byte[] left = currentLayer.get(i);
                    byte[] right = currentLayer.get(i + 1);

                    byte[] first = left;
                    byte[] second = right;

                    if (sortPairs) {
                        if (Arrays.compareUnsigned(left, right) > 0) {
                            first = right;
                            second = left;
                        }
                    }

                    byte[] combined = concat(first, second);
                    nextLayer.add(Hash.sha3(combined));
                }
            }

            layers.add(nextLayer);
        }
    }

    public byte[] getRoot() {
        if (layers.isEmpty()) {
            return new byte[32];
        }
        List<byte[]> topLayer = layers.get(layers.size() - 1);
        return topLayer.isEmpty() ? new byte[32] : topLayer.get(0);
    }

    public String getHexRoot() {
        return Numeric.toHexString(getRoot());
    }

    public List<ProofItem> getProof(int leafIndex) {
        List<ProofItem> proof = new ArrayList<>();
        int index = leafIndex;

        for (int i = 0; i < layers.size() - 1; i++) {
            List<byte[]> layer = layers.get(i);
            boolean isRightNode = (index % 2) == 1;
            int pairIndex = isRightNode ? index - 1 : index + 1;

            if (pairIndex < layer.size()) {
                byte[] sibling = layer.get(pairIndex);
                byte[] currentNode = layer.get(index);

                String position;
                if (sortPairs) {
                    position = (Arrays.compareUnsigned(sibling, currentNode) <= 0) ? "left" : "right";
                } else {
                    position = isRightNode ? "left" : "right";
                }

                List<Integer> byteList = new ArrayList<>(sibling.length);
                for (byte b : sibling) {
                    byteList.add(b & 0xFF);
                }

                proof.add(new ProofItem(position, new ProofItem.BufferData("Buffer", byteList)));
            }

            index = index / 2;
        }

        return proof;
    }

    public static byte[] concat(byte[] a, byte[] b) {
        byte[] combined = new byte[a.length + b.length];
        System.arraycopy(a, 0, combined, 0, a.length);
        System.arraycopy(b, 0, combined, a.length, b.length);
        return combined;
    }
}
