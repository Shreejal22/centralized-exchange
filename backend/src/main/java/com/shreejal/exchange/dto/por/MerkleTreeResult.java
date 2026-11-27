package com.shreejal.exchange.dto.por;

import java.math.BigInteger;

public record MerkleTreeResult(
        String root,
        byte[] rootBytes,
        BigInteger totalAssets,
        BigInteger totalLiabilities
) {}
