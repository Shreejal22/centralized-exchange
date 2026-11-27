package com.shreejal.exchange.dto;

import java.util.List;

public record OrderBookSnapshot(
        String symbol,
        long sequence,
        List<LevelDto> bids,
        List<LevelDto> asks,
        String bestBid,
        String bestAsk
) {}