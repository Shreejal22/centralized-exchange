package com.shreejal.exchange.service;

import com.shreejal.exchange.dto.CandleResponse;
import com.shreejal.exchange.model.Candle;
import com.shreejal.exchange.model.Trade;
import com.shreejal.exchange.model.TradingPair;
import com.shreejal.exchange.repository.CandleRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class CandleAggregationService {

    private final CandleRepository candleRepository;
    private final SimpMessagingTemplate messagingTemplate;

    public static final List<String> INTERVALS = List.of("1m", "5m", "15m", "1h", "4h", "1d");

    @Transactional
    public void aggregateTrade(Trade trade) {
        TradingPair pair = trade.getTradingPair();
        Instant executedAt = trade.getExecutedAt() != null ? trade.getExecutedAt() : Instant.now();
        BigDecimal price = trade.getPrice();
        BigDecimal quantity = trade.getQuantity();
        BigDecimal quoteQuantity = trade.getQuoteQuantity();

        for (String interval : INTERVALS) {
            try {
                Instant openTime = computeBucketOpenTime(executedAt, interval);

                Candle candle = candleRepository.findByTradingPairAndIntervalAndOpenTime(pair, interval, openTime)
                        .orElseGet(() -> {
                            Candle c = new Candle();
                            c.setTradingPair(pair);
                            c.setInterval(interval);
                            c.setOpenTime(openTime);
                            c.setOpen(price);
                            c.setHigh(price);
                            c.setLow(price);
                            c.setClose(price);
                            c.setVolume(BigDecimal.ZERO);
                            c.setQuoteVolume(BigDecimal.ZERO);
                            c.setTradeCount(0);
                            return c;
                        });

                candle.setHigh(candle.getHigh().max(price));
                candle.setLow(candle.getLow().min(price));
                candle.setClose(price);
                candle.setVolume(candle.getVolume().add(quantity));
                candle.setQuoteVolume(candle.getQuoteVolume().add(quoteQuantity));
                candle.setTradeCount(candle.getTradeCount() + 1);

                candle = candleRepository.saveAndFlush(candle);

                // Broadcast live candle update over WebSocket
                CandleResponse response = CandleResponse.from(candle);
                String symbol = pair.getSymbol();
                messagingTemplate.convertAndSend("/topic/market." + symbol + ".candles", response);
                messagingTemplate.convertAndSend("/topic/market." + symbol.replace("_", "-") + ".candles", response);
            } catch (Exception e) {
                log.warn("Failed to aggregate candle for interval {}: {}", interval, e.getMessage());
            }
        }
    }

    public Instant computeBucketOpenTime(Instant time, String interval) {
        long epochSec = time.getEpochSecond();
        return switch (interval) {
            case "1m" -> time.truncatedTo(ChronoUnit.MINUTES);
            case "5m" -> Instant.ofEpochSecond(epochSec - (epochSec % 300));
            case "15m" -> Instant.ofEpochSecond(epochSec - (epochSec % 900));
            case "1h" -> time.truncatedTo(ChronoUnit.HOURS);
            case "4h" -> Instant.ofEpochSecond(epochSec - (epochSec % 14400));
            case "1d" -> time.truncatedTo(ChronoUnit.DAYS);
            default -> time.truncatedTo(ChronoUnit.MINUTES);
        };
    }
}
