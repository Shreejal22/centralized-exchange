package com.shreejal.exchange.dto;

import java.math.BigDecimal;

public record TickerResponse(
        String symbol,
        BigDecimal lastPrice,
        BigDecimal highPrice,
        BigDecimal lowPrice,
        BigDecimal volume,
        BigDecimal quoteVolume,
        BigDecimal change24h
) {
    public TickerResponse(
            String symbol,
            BigDecimal lastPrice,
            BigDecimal highPrice,
            BigDecimal lowPrice,
            BigDecimal volume,
            BigDecimal quoteVolume
    ) {
        this(symbol, lastPrice, highPrice, lowPrice, volume, quoteVolume, BigDecimal.ZERO);
    }
}