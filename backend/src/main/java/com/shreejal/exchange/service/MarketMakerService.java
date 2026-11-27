package com.shreejal.exchange.service;

import com.shreejal.exchange.config.MarketMakerProperties;
import com.shreejal.exchange.dto.PlaceOrderRequest;
import com.shreejal.exchange.matching.OrderSide;
import com.shreejal.exchange.matching.OrderType;
import com.shreejal.exchange.matching.TimeInForce;
import com.shreejal.exchange.model.Order;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicLong;
import java.util.concurrent.atomic.AtomicReference;

@Slf4j
@Service
public class MarketMakerService {

    private final ExternalPriceFeedService priceFeedService;
    private final OrderService orderService;
    private final com.shreejal.exchange.repository.OrderRepository orderRepository;
    private final MarketMakerProperties properties;

    private final AtomicBoolean running = new AtomicBoolean(false);
    private final Set<Long> activeMakerOrderIds = ConcurrentHashMap.newKeySet();
    private final AtomicLong totalQuotesPlaced = new AtomicLong(0);
    private final AtomicLong totalTradesTriggered = new AtomicLong(0);
    private final AtomicInteger tickCounter = new AtomicInteger(0);
    private final AtomicReference<BigDecimal> lastMidPrice = new AtomicReference<>(new BigDecimal("65000.00"));
    private final Random random = new Random();

    public MarketMakerService(
            ExternalPriceFeedService priceFeedService,
            OrderService orderService,
            com.shreejal.exchange.repository.OrderRepository orderRepository,
            MarketMakerProperties properties
    ) {
        this.priceFeedService = priceFeedService;
        this.orderService = orderService;
        this.orderRepository = orderRepository;
        this.properties = properties;
        this.running.set(properties.isEnabled());
        if (properties.isEnabled()) {
            cancelActiveQuotes();
            log.info("🤖 [MarketMaker] Service initialized and ACTIVE for pair: {}", properties.getSymbol());
        }
    }

    public boolean isRunning() {
        return running.get();
    }

    public void start() {
        running.set(true);
        log.info("🤖 [MarketMaker] Bot STARTED.");
    }

    public void stop() {
        running.set(false);
        cancelActiveQuotes();
        log.info("🤖 [MarketMaker] Bot STOPPED and resting quotes canceled.");
    }

    public Map<String, Object> getStatus() {
        String symbol = properties.getSymbol();
        BigDecimal currentMid = lastMidPrice.get();
        return Map.of(
                "running", running.get(),
                "symbol", symbol,
                "midPrice", currentMid,
                "priceSource", priceFeedService.getPriceSource(symbol),
                "activeQuotesCount", activeMakerOrderIds.size(),
                "totalQuotesPlaced", totalQuotesPlaced.get(),
                "totalTradesTriggered", totalTradesTriggered.get(),
                "depthTiers", properties.getDepth(),
                "spreadPct", properties.getSpreadPct(),
                "timestamp", Instant.now().toString()
        );
    }

    /**
     * Executes one complete quoting and volume cycle.
     */
    public synchronized Map<String, Object> step() {
        return executeCycle();
    }

    @Scheduled(fixedDelayString = "${exchange.market-maker.interval-ms:2500}")
    public void scheduledTick() {
        if (!running.get()) {
            return;
        }
        try {
            executeCycle();
        } catch (Exception e) {
            log.error("🤖 [MarketMaker] Error during quoting cycle: {}", e.getMessage(), e);
        }
    }

    private synchronized Map<String, Object> executeCycle() {
        String symbol = properties.getSymbol();
        BigDecimal midPrice = priceFeedService.getMidPrice(symbol);
        if (midPrice == null || midPrice.compareTo(BigDecimal.ZERO) <= 0) {
            midPrice = new BigDecimal("65000.00");
        }
        lastMidPrice.set(midPrice);

        // Keep a copy of old quote IDs to cancel AFTER new quotes are placed
        List<Long> oldQuotesToCancel = new ArrayList<>(activeMakerOrderIds);

        // 1. Generate Multi-Layer Avellaneda-Stoikov Liquidity Ladder FIRST
        List<Long> newPlacedOrderIds = new ArrayList<>();
        int depth = Math.max(1, Math.min(properties.getDepth(), 15));
        BigDecimal baseSpread = properties.getSpreadPct();

        for (int i = 1; i <= depth; i++) {
            // Non-linear tier spreads: 1x, 2.5x, 4.5x, 7x, 10x
            double multiplier = Math.pow(i, 1.3);
            BigDecimal tierSpread = baseSpread.multiply(BigDecimal.valueOf(multiplier));

            BigDecimal bidPrice = midPrice.multiply(BigDecimal.ONE.subtract(tierSpread))
                    .setScale(2, RoundingMode.HALF_UP);
            BigDecimal askPrice = midPrice.multiply(BigDecimal.ONE.add(tierSpread))
                    .setScale(2, RoundingMode.HALF_UP);

            // Realistic tiered quantities: deeper levels have larger sizes
            double baseSize = 0.05 + (i * 0.08) + (random.nextDouble() * 0.04);
            BigDecimal qty = BigDecimal.valueOf(baseSize).setScale(4, RoundingMode.HALF_UP);

            // Place Bid (Maker User)
            try {
                PlaceOrderRequest bidReq = new PlaceOrderRequest();
                bidReq.setSymbol(symbol);
                bidReq.setSide(OrderSide.BUY);
                bidReq.setOrderType(OrderType.LIMIT);
                bidReq.setTimeInForce(TimeInForce.GTC);
                bidReq.setPrice(bidPrice);
                bidReq.setQuantity(qty);

                Order bidOrder = orderService.placeOrder(properties.getMakerUserId(), bidReq);
                if (bidOrder != null && "NEW".equals(bidOrder.getStatus())) {
                    newPlacedOrderIds.add(bidOrder.getId());
                    totalQuotesPlaced.incrementAndGet();
                }
            } catch (Exception e) {
                log.warn("🤖 [MarketMaker] Failed to place BID tier {}: {}", i, e.getMessage());
            }

            // Place Ask (Maker User)
            try {
                PlaceOrderRequest askReq = new PlaceOrderRequest();
                askReq.setSymbol(symbol);
                askReq.setSide(OrderSide.SELL);
                askReq.setOrderType(OrderType.LIMIT);
                askReq.setTimeInForce(TimeInForce.GTC);
                askReq.setPrice(askPrice);
                askReq.setQuantity(qty);

                Order askOrder = orderService.placeOrder(properties.getMakerUserId(), askReq);
                if (askOrder != null && "NEW".equals(askOrder.getStatus())) {
                    newPlacedOrderIds.add(askOrder.getId());
                    totalQuotesPlaced.incrementAndGet();
                }
            } catch (Exception e) {
                log.warn("🤖 [MarketMaker] Failed to place ASK tier {}: {}", i, e.getMessage());
            }
        }

        // Update active maker orders
        activeMakerOrderIds.clear();
        activeMakerOrderIds.addAll(newPlacedOrderIds);

        // 2. Safely cancel previous quotes AFTER new quotes are already live on the book
        for (Long oldId : oldQuotesToCancel) {
            try {
                orderService.cancelOrder(properties.getMakerUserId(), oldId);
            } catch (Exception ignored) {
            }
        }

        // 3. Periodic Simulated Taker Volume (Crosses the spread to produce live trades & animate charts)
        int currentTick = tickCounter.incrementAndGet();
        boolean executedTakerTrade = false;
        if (properties.isTakerEnabled() && (currentTick % Math.max(1, properties.getTakerIntervalTicks()) == 0)) {
            executedTakerTrade = simulateTakerTrade(symbol, midPrice);
        }

        return Map.of(
                "symbol", symbol,
                "midPrice", midPrice,
                "quotesPlaced", newPlacedOrderIds.size(),
                "takerTradeExecuted", executedTakerTrade,
                "activeQuotes", activeMakerOrderIds.size()
        );
    }

    private boolean simulateTakerTrade(String symbol, BigDecimal midPrice) {
        try {
            Long takerUserId = properties.getTakerUserId();
            boolean isBuy = random.nextBoolean();
            double takerQtyDouble = 0.01 + (random.nextDouble() * 0.04);
            BigDecimal takerQty = BigDecimal.valueOf(takerQtyDouble).setScale(4, RoundingMode.HALF_UP);

            // Crossing limit order to guarantee execution against Level 1 resting quote
            BigDecimal crossingPrice;
            if (isBuy) {
                // Taker Buys: crosses ask spread
                crossingPrice = midPrice.multiply(BigDecimal.ONE.add(properties.getSpreadPct().multiply(new BigDecimal("2"))))
                        .setScale(2, RoundingMode.HALF_UP);
            } else {
                // Taker Sells: crosses bid spread
                crossingPrice = midPrice.multiply(BigDecimal.ONE.subtract(properties.getSpreadPct().multiply(new BigDecimal("2"))))
                        .setScale(2, RoundingMode.HALF_UP);
            }

            PlaceOrderRequest takerReq = new PlaceOrderRequest();
            takerReq.setSymbol(symbol);
            takerReq.setSide(isBuy ? OrderSide.BUY : OrderSide.SELL);
            takerReq.setOrderType(OrderType.LIMIT);
            takerReq.setTimeInForce(TimeInForce.IOC); // Immediate or Cancel
            takerReq.setPrice(crossingPrice);
            takerReq.setQuantity(takerQty);

            Order filledOrder = orderService.placeOrder(takerUserId, takerReq);
            if (filledOrder != null) {
                totalTradesTriggered.incrementAndGet();
                log.info("⚡ [MarketMaker] Taker flow executed: {} {} @ {} for user {}",
                        isBuy ? "BUY" : "SELL", takerQty, crossingPrice, takerUserId);
                return true;
            }
        } catch (Exception e) {
            log.warn("🤖 [MarketMaker] Taker trade execution skipped: {}", e.getMessage());
        }
        return false;
    }

    private void cancelActiveQuotes() {
        Long makerUserId = properties.getMakerUserId();
        // Cancel all known in-memory active quotes
        Iterator<Long> it = activeMakerOrderIds.iterator();
        while (it.hasNext()) {
            Long orderId = it.next();
            try {
                orderService.cancelOrder(makerUserId, orderId);
            } catch (Exception ignored) {
                // Order may have already been matched or canceled
            }
            it.remove();
        }

        // On cold-start or re-sync, ensure database resting maker orders for symbol are also cancelled
        if (orderRepository != null) {
            try {
                List<Order> restingOrders = orderRepository.findByUser_IdAndTradingPair_SymbolAndStatusIn(
                        makerUserId,
                        properties.getSymbol(),
                        List.of("NEW", "PARTIALLY_FILLED")
                );
                for (Order resting : restingOrders) {
                    try {
                        orderService.cancelOrder(makerUserId, resting.getId());
                    } catch (Exception ignored) {
                    }
                }
            } catch (Exception e) {
                log.debug("Database cleanup of maker quotes skipped: {}", e.getMessage());
            }
        }
    }
}
