package com.shreejal.exchange.service;

import com.shreejal.exchange.dto.LevelDto;
import com.shreejal.exchange.dto.OrderBookSnapshot;
import com.shreejal.exchange.matching.MatchingEngine;
import com.shreejal.exchange.model.Order;
import com.shreejal.exchange.model.TradingPair;
import com.shreejal.exchange.repository.OrderRepository;
import com.shreejal.exchange.repository.TradingPairRepository;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.*;

@Service
public class OrderBookService {

    private final MatchingEngine matchingEngine;
    private final com.shreejal.exchange.matching.MatchingEngineRegistry matchingEngineRegistry;
    private final SimpMessagingTemplate ws;
    private final OrderRepository orderRepository;
    private final TradingPairRepository tradingPairRepository;
    private final SequenceService sequenceService;

    public OrderBookService(
            MatchingEngine matchingEngine,
            com.shreejal.exchange.matching.MatchingEngineRegistry matchingEngineRegistry,
            SimpMessagingTemplate ws,
            OrderRepository orderRepository,
            TradingPairRepository tradingPairRepository,
            SequenceService sequenceService
    ) {
        this.matchingEngine = matchingEngine;
        this.matchingEngineRegistry = matchingEngineRegistry;
        this.ws = ws;
        this.orderRepository = orderRepository;
        this.tradingPairRepository = tradingPairRepository;
        this.sequenceService = sequenceService;
    }

    @Transactional(readOnly = true)
    public OrderBookSnapshot snapshot(String symbol, int depth) {
        String dbSymbol = symbol.replace("-", "_").toUpperCase();

        // 1. Prioritize In-Memory Order Book for sub-millisecond execution
        MatchingEngine engine = matchingEngineRegistry.getOrCreate(dbSymbol);
        var orderBook = (engine != null) ? engine.getOrderBook() : matchingEngine.getOrderBook();

        if (orderBook != null && (!orderBook.getBids().isEmpty() || !orderBook.getAsks().isEmpty())) {
            List<LevelDto> bids = orderBook.getBids().entrySet().stream()
                    .limit(depth)
                    .map(entry -> new LevelDto(
                            entry.getKey().toPlainString(),
                            entry.getValue().getTotalRemainingQuantity().toPlainString()
                    ))
                    .toList();

            List<LevelDto> asks = orderBook.getAsks().entrySet().stream()
                    .limit(depth)
                    .map(entry -> new LevelDto(
                            entry.getKey().toPlainString(),
                            entry.getValue().getTotalRemainingQuantity().toPlainString()
                    ))
                    .toList();

            String bestBid = bids.isEmpty() ? null : bids.getFirst().price();
            String bestAsk = asks.isEmpty() ? null : asks.getFirst().price();

            long seq = sequenceService.nextSequence("market:" + dbSymbol);
            return new OrderBookSnapshot(symbol, seq, bids, asks, bestBid, bestAsk);
        }

        // 2. Fallback to DB open orders if in-memory book hasn't been loaded yet
        TradingPair pair = tradingPairRepository.findBySymbol(dbSymbol).orElse(null);
        if (pair != null) {
            List<Order> openOrders = orderRepository.findByTradingPairAndStatusInOrderByIdAsc(
                    pair, List.of("NEW", "PARTIALLY_FILLED")
            );

            if (!openOrders.isEmpty()) {
                Map<BigDecimal, BigDecimal> bidsMap = new TreeMap<>(Comparator.reverseOrder());
                Map<BigDecimal, BigDecimal> asksMap = new TreeMap<>();

                for (Order order : openOrders) {
                    if (order.getPrice() == null) continue;
                    BigDecimal remaining = order.getQuantity().subtract(order.getFilledQuantity());
                    if (remaining.signum() <= 0) continue;

                    if ("BUY".equalsIgnoreCase(order.getSide())) {
                        bidsMap.merge(order.getPrice(), remaining, BigDecimal::add);
                    } else if ("SELL".equalsIgnoreCase(order.getSide())) {
                        asksMap.merge(order.getPrice(), remaining, BigDecimal::add);
                    }
                }

                List<LevelDto> bids = bidsMap.entrySet().stream()
                        .limit(depth)
                        .map(entry -> new LevelDto(
                                entry.getKey().toPlainString(),
                                entry.getValue().toPlainString()
                        ))
                        .toList();

                List<LevelDto> asks = asksMap.entrySet().stream()
                        .limit(depth)
                        .map(entry -> new LevelDto(
                                entry.getKey().toPlainString(),
                                entry.getValue().toPlainString()
                        ))
                        .toList();

                String bestBid = bids.isEmpty() ? null : bids.getFirst().price();
                String bestAsk = asks.isEmpty() ? null : asks.getFirst().price();

                long seq = sequenceService.nextSequence("market:" + dbSymbol);
                return new OrderBookSnapshot(symbol, seq, bids, asks, bestBid, bestAsk);
            }
        }

        long fallbackSeq = sequenceService.nextSequence("market:" + dbSymbol);
        return new OrderBookSnapshot(symbol, fallbackSeq, List.of(), List.of(), null, null);
    }

    @Scheduled(fixedRate = 250)
    public void publishSnapshots() {
        for (String symbol : activeSymbols()) {
            OrderBookSnapshot snap = snapshot(symbol, 50);
            String dashed = symbol.replace("_", "-");
            ws.convertAndSend("/topic/market." + dashed + ".orderBook", snap);
            ws.convertAndSend("/topic/market." + dashed + ".orderbook", snap);
            ws.convertAndSend("/topic/market." + symbol + ".orderBook", snap);
            ws.convertAndSend("/topic/market." + symbol + ".orderbook", snap);
        }
    }

    private Set<String> activeSymbols() {
        return Set.of("BTC_USDT");
    }
}