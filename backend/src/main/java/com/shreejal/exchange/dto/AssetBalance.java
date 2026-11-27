package com.shreejal.exchange.dto;

import com.shreejal.exchange.model.Balance;

import java.math.BigDecimal;

public record AssetBalance(
        String asset,
        BigDecimal available,
        BigDecimal locked,
        BigDecimal total
) {
    public static AssetBalance from(Balance balance) {
        return new AssetBalance(
                balance.getAsset().getSymbol(),
                balance.getAvailable(),
                balance.getReserved(),                          // ← mapped to "locked"
                balance.getAvailable().add(balance.getReserved())
        );
    }
}