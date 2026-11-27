package com.shreejal.exchange.service;

import com.shreejal.exchange.matching.MatchingEngine;
import com.shreejal.exchange.matching.MatchingEngineRegistry;
import com.shreejal.exchange.matching.OrderMatchingMapper;
import com.shreejal.exchange.model.Order;
import com.shreejal.exchange.model.TradingPair;
import com.shreejal.exchange.repository.OrderRepository;
import com.shreejal.exchange.repository.TradingPairRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
public class MatchingEngineWarmupRunner implements CommandLineRunner {

    private final MatchingEngineRegistry matchingEngineRegistry;
    private final OrderRepository orderRepository;
    private final TradingPairRepository tradingPairRepository;

    @Override
    public void run(String... args) {
        long start = System.currentTimeMillis();
        List<TradingPair> pairs = tradingPairRepository.findAll();
        int totalRestored = 0;

        for (TradingPair pair : pairs) {
            String symbol = pair.getSymbol();
            MatchingEngine engine = matchingEngineRegistry.getOrCreate(symbol);

            List<Order> openOrders = orderRepository.findByTradingPairAndStatusInOrderByIdAsc(
                    pair, List.of("NEW", "PARTIALLY_FILLED")
            );

            for (Order order : openOrders) {
                try {
                    engine.restoreRestingOrder(OrderMatchingMapper.toRestingMatchingOrder(order));
                    totalRestored++;
                } catch (Exception e) {
                    log.debug("Skipping order {} during engine warmup: {}", order.getId(), e.getMessage());
                }
            }
        }

        long duration = System.currentTimeMillis() - start;
        log.info("⚡ [MatchingEngine] In-memory order books rehydrated with {} resting orders across {} pairs in {} ms",
                totalRestored, pairs.size(), duration);
    }
}
