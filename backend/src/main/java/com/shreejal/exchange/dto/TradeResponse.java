package com.shreejal.exchange.dto;

import com.shreejal.exchange.model.Trade;
import java.math.BigDecimal;
import java.time.Instant;

public record TradeResponse(
        Long id,
        BigDecimal price,
        BigDecimal quantity,
        BigDecimal quoteQuantity,
        Instant executedAt,
        String takerSide
) {
    public static TradeResponse from(Trade trade) {
        return new TradeResponse(
                trade.getId(),
                trade.getPrice(),
                trade.getQuantity(),
                trade.getQuoteQuantity(),
                trade.getExecutedAt(),
                // The taker's side determines the market direction
                trade.getTakerOrder().getSide()
        );
    }
}