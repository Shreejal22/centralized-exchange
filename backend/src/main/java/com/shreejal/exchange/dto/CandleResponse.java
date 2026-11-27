package com.shreejal.exchange.dto;

import com.shreejal.exchange.model.Candle;
import java.math.BigDecimal;
import java.time.Instant;

public record CandleResponse(
        Instant openTime,
        BigDecimal open,
        BigDecimal high,
        BigDecimal low,
        BigDecimal close,
        BigDecimal volume
) {
    public static CandleResponse from(Candle candle) {
        return new CandleResponse(
                candle.getOpenTime(),
                candle.getOpen(),
                candle.getHigh(),
                candle.getLow(),
                candle.getClose(),
                candle.getVolume()
        );
    }
}