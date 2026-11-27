package com.shreejal.exchange.dto;

import java.math.BigDecimal;
import java.util.List;

public record OrderBookResponse(
        String symbol,
        List<Entry> bids,
        List<Entry> asks,
        long timestamp
) {
    public record Entry(
            BigDecimal price,
            BigDecimal quantity
    ) {}
}