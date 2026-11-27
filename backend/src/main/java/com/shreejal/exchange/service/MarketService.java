package com.shreejal.exchange.service;

import com.shreejal.exchange.dto.CandleResponse;
import com.shreejal.exchange.dto.OrderBookResponse;
import com.shreejal.exchange.dto.TickerResponse;
import com.shreejal.exchange.dto.TradeResponse;
import com.shreejal.exchange.matching.MatchingEngine;
import com.shreejal.exchange.matching.MatchingEngineRegistry;
import com.shreejal.exchange.matching.OrderBook;
import com.shreejal.exchange.model.Trade;
import com.shreejal.exchange.repository.CandleRepository;
import com.shreejal.exchange.repository.TradeRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import lombok.extern.slf4j.Slf4j;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Slf4j
@Service
public class MarketService {

    private final MatchingEngineRegistry matchingEngineRegistry;
    private final TradeRepository tradeRepository;
    private final CandleRepository candleRepository;
    private final org.springframework.data.redis.core.StringRedisTemplate redisTemplate;
    private final com.fasterxml.jackson.databind.ObjectMapper objectMapper;

    public MarketService(
            MatchingEngineRegistry matchingEngineRegistry,
            TradeRepository tradeRepository,
            CandleRepository candleRepository,
            org.springframework.data.redis.core.StringRedisTemplate redisTemplate,
            com.fasterxml.jackson.databind.ObjectMapper objectMapper
    ) {
        this.matchingEngineRegistry = matchingEngineRegistry;
        this.tradeRepository = tradeRepository;
        this.candleRepository = candleRepository;
        this.redisTemplate = redisTemplate;
        this.objectMapper = objectMapper;
    }

    public OrderBookResponse getOrderBook(String symbol, int limit) {
        MatchingEngine engine = matchingEngineRegistry.getOrCreate(symbol);
        OrderBook orderBook = engine.getOrderBook();

        List<OrderBookResponse.Entry> bids = orderBook.getBids().entrySet().stream()
                .limit(limit)
                .map(entry -> new OrderBookResponse.Entry(
                        entry.getKey(),
                        entry.getValue().getTotalRemainingQuantity()
                ))
                .toList();

        List<OrderBookResponse.Entry> asks = orderBook.getAsks().entrySet().stream()
                .limit(limit)
                .map(entry -> new OrderBookResponse.Entry(
                        entry.getKey(),
                        entry.getValue().getTotalRemainingQuantity()
                ))
                .toList();

        return new OrderBookResponse(
                symbol,
                bids,
                asks,
                Instant.now().toEpochMilli()
        );
    }

    public Page<TradeResponse> getRecentTrades(String symbol, Pageable pageable) {
        return tradeRepository
                .findByTradingPair_SymbolOrderByExecutedAtDesc(symbol, pageable)
                .map(TradeResponse::from);
    }

    public TickerResponse getTicker(String symbol) {
        String cacheKey = "cache:ticker:" + symbol;
        try {
            String cached = redisTemplate.opsForValue().get(cacheKey);
            if (cached != null && !cached.isBlank()) {
                return objectMapper.readValue(cached, TickerResponse.class);
            }
        } catch (Exception e) {
            log.debug("Redis ticker read bypassed for {}: {}", symbol, e.getMessage());
        }

        // Get the last traded price
        BigDecimal lastPrice = tradeRepository
                .findFirstByTradingPair_SymbolOrderByExecutedAtDesc(symbol)
                .map(Trade::getPrice)
                .orElse(BigDecimal.ZERO);

        // Get the 24h window
        Instant twentyFourHoursAgo = Instant.now().minus(24, ChronoUnit.HOURS);

        // Get the aggregated stats
        TradeRepository.TickerStats stats = tradeRepository.get24hStats(symbol, twentyFourHoursAgo);

        BigDecimal openPrice = tradeRepository
                .findFirstByTradingPair_SymbolAndExecutedAtGreaterThanEqualOrderByExecutedAtAsc(symbol, twentyFourHoursAgo)
                .map(Trade::getPrice)
                .orElse(lastPrice);

        BigDecimal change24h = BigDecimal.ZERO;
        if (openPrice != null && openPrice.compareTo(BigDecimal.ZERO) > 0 && lastPrice.compareTo(BigDecimal.ZERO) > 0) {
            change24h = lastPrice.subtract(openPrice)
                    .divide(openPrice, 4, java.math.RoundingMode.HALF_UP)
                    .multiply(new BigDecimal("100"));
        }

        TickerResponse response;
        if (stats == null || stats.getHighPrice() == null) {
            response = new TickerResponse(symbol, lastPrice, lastPrice, lastPrice, BigDecimal.ZERO, BigDecimal.ZERO, change24h);
        } else {
            response = new TickerResponse(
                    symbol,
                    lastPrice,
                    stats.getHighPrice(),
                    stats.getLowPrice(),
                    stats.getVolume(),
                    stats.getQuoteVolume(),
                    change24h
            );
        }

        try {
            redisTemplate.opsForValue().set(cacheKey, objectMapper.writeValueAsString(response), java.time.Duration.ofSeconds(3));
        } catch (Exception e) {
            log.debug("Redis ticker write bypassed: {}", e.getMessage());
        }

        return response;
    }

    public List<CandleResponse> getCandles(String symbol, String interval, int limit) {
        // Fetch the 'limit' most recent candles for this symbol and interval
        return candleRepository
                .findByTradingPair_SymbolAndIntervalOrderByOpenTimeDesc(
                        symbol,
                        interval,
                        PageRequest.of(0, limit)
                )
                .getContent()
                .stream()
                .map(CandleResponse::from)
                .toList();
    }
}