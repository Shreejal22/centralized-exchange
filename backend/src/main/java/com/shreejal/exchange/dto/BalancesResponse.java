package com.shreejal.exchange.dto;

import com.shreejal.exchange.model.Balance;

import java.util.List;

public record BalancesResponse(List<AssetBalance> balances) {
    public static BalancesResponse from(List<Balance> rows) {
        return new BalancesResponse(
                rows.stream().map(AssetBalance::from).toList()
        );
    }
}