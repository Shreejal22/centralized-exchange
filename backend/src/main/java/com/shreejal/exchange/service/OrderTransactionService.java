package com.shreejal.exchange.service;

import com.shreejal.exchange.dto.PlaceOrderRequest;
import com.shreejal.exchange.matching.MatchingEngine;
import com.shreejal.exchange.matching.MatchingOrder;
import com.shreejal.exchange.matching.MatchingResult;
import com.shreejal.exchange.matching.OrderSide;
import com.shreejal.exchange.matching.OrderStatus;
import com.shreejal.exchange.matching.OrderType;
import com.shreejal.exchange.matching.TimeInForce;
import com.shreejal.exchange.model.Account;
import com.shreejal.exchange.model.AccountType;
import com.shreejal.exchange.model.Asset;
import com.shreejal.exchange.model.LedgerEntryType;
import com.shreejal.exchange.model.Order;
import com.shreejal.exchange.model.OutboxEvent;
import com.shreejal.exchange.model.Trade;
import com.shreejal.exchange.model.TradingPair;
import com.shreejal.exchange.model.TransactionType;
import com.shreejal.exchange.model.User;
import com.shreejal.exchange.model.Wallet;
import com.shreejal.exchange.repository.AccountRepository;
import com.shreejal.exchange.repository.OrderRepository;
import com.shreejal.exchange.repository.OutboxEventRepository;
import com.shreejal.exchange.repository.TradeRepository;
import com.shreejal.exchange.repository.TradingPairRepository;
import com.shreejal.exchange.repository.UserRepository;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.fasterxml.jackson.core.JacksonException;
import com.fasterxml.jackson.databind.ObjectMapper;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class OrderTransactionService {

    private final UserRepository userRepository;
    private final TradingPairRepository tradingPairRepository;
    private final OrderRepository orderRepository;
    private final TradeRepository tradeRepository;
    private final WalletService walletService;
    private final BalanceService balanceService;
    private final LedgerService ledgerService;
    private final AccountRepository accountRepository;
    private final OutboxEventRepository outboxEventRepository;
    private final ObjectMapper objectMapper;
    private final SequenceService sequenceService;
    private final CandleAggregationService candleAggregationService;
    private final com.shreejal.exchange.metrics.ExchangeMetrics exchangeMetrics;

    public OrderTransactionService(
            UserRepository userRepository,
            TradingPairRepository tradingPairRepository,
            OrderRepository orderRepository,
            TradeRepository tradeRepository,
            WalletService walletService,
            BalanceService balanceService,
            LedgerService ledgerService,
            AccountRepository accountRepository,
            OutboxEventRepository outboxEventRepository,
            ObjectMapper objectMapper,
            SequenceService sequenceService,
            CandleAggregationService candleAggregationService,
            com.shreejal.exchange.metrics.ExchangeMetrics exchangeMetrics
    ) {
        this.userRepository = userRepository;
        this.tradingPairRepository = tradingPairRepository;
        this.orderRepository = orderRepository;
        this.tradeRepository = tradeRepository;
        this.walletService = walletService;
        this.balanceService = balanceService;
        this.ledgerService = ledgerService;
        this.accountRepository = accountRepository;
        this.outboxEventRepository = outboxEventRepository;
        this.objectMapper = objectMapper;
        this.sequenceService = sequenceService;
        this.candleAggregationService = candleAggregationService;
        this.exchangeMetrics = exchangeMetrics;
    }

    @Transactional
    public Order execute(
            PlaceOrderRequest request,
            MatchingEngine engine
    ) {
        if (request == null || request.getUserId() == null) {
            throw new IllegalArgumentException("A valid user ID is required in the request");
        }
        return execute(request.getUserId(), request, engine);
    }

    @Transactional
    public Order execute(
            Long userId,
            PlaceOrderRequest request,
            MatchingEngine engine
    ) {
        if (userId == null || userId <= 0) {
            throw new IllegalArgumentException("A valid user ID is required");
        }

        validateRequest(request);

        if (engine == null) {
            throw new IllegalArgumentException("Matching engine cannot be null");
        }

        User user = userRepository.findByIdForUpdate(userId)
                .orElseThrow(() -> new EntityNotFoundException("User not found"));

        String clientOrderId = request.getClientOrderId();


        if (clientOrderId != null && !clientOrderId.isBlank()) {
            var existingOrder = orderRepository.findByUser_IdAndClientOrderId(user.getId(), clientOrderId);

            if (existingOrder.isPresent()) {
                Order original = existingOrder.get();

                // Enhanced mismatch logging to see exactly what went wrong
                if (!original.getTradingPair().getSymbol().equals(request.getSymbol())) {
                    throw new IllegalArgumentException("clientOrderId was already used with a different SYMBOL");
                }
                if (!original.getSide().equals(request.getSide().name())) {
                    throw new IllegalArgumentException("clientOrderId was already used with a different SIDE");
                }
                if (!original.getOrderType().equals(request.getOrderType().name())) {
                    throw new IllegalArgumentException("clientOrderId was already used with a different ORDER TYPE");
                }
                if (!original.getTimeInForce().equals(request.getTimeInForce().name())) {
                    throw new IllegalArgumentException("clientOrderId was already used with a different TIME IN FORCE");
                }
                if (original.getQuantity().compareTo(request.getQuantity()) != 0) {
                    throw new IllegalArgumentException("clientOrderId was already used with a different QUANTITY");
                }
                if (!samePrice(original.getPrice(), request.getPrice())) {
                    throw new IllegalArgumentException("clientOrderId was already used with a different PRICE");
                }

                // If it passes all checks, return the original order (successful idempotent request)
                return original;
            }
        }

        TradingPair pair = tradingPairRepository
                .findBySymbol(request.getSymbol())
                .orElseThrow(() -> new EntityNotFoundException("Trading pair not found: " + request.getSymbol()));

        Wallet wallet = walletService.getOrCreateWallet(user.getId());

        BigDecimal reservedAmount = calculateReservation(request, engine);

        Asset reservedAsset = request.getSide() == OrderSide.BUY
                ? pair.getQuoteAsset()
                : pair.getBaseAsset();

        if (reservedAmount.signum() > 0) {
            balanceService.lock(wallet, reservedAsset, reservedAmount);
        }

        Order order = new Order();
        order.setMatchingId(UUID.randomUUID());
        order.setUser(user);
        order.setTradingPair(pair);
        order.setSide(request.getSide().name());
        order.setOrderType(request.getOrderType().name());
        order.setTimeInForce(request.getTimeInForce().name());
        order.setPrice(request.getPrice());
        order.setQuantity(request.getQuantity());
        order.setFilledQuantity(BigDecimal.ZERO);
        order.setStatus("NEW");
        order.setClientOrderId(clientOrderId);

        try {
            order = orderRepository.saveAndFlush(order);
        } catch (org.springframework.dao.DataIntegrityViolationException e) {
            // If two requests hit at the exact same time, the DB throws this unique constraint error.
            // We gracefully catch it and return the existing order that won the race.
            return orderRepository.findByUser_IdAndClientOrderId(user.getId(), clientOrderId)
                    .orElseThrow(() -> new IllegalStateException("Order creation failed and original not found", e));
        }

        MatchingOrder matchingOrder = new MatchingOrder(
                user.getId(),
                order.getMatchingId(),
                pair.getSymbol(),
                request.getSide(),
                request.getOrderType(),
                request.getPrice(),
                request.getQuantity(),
                request.getTimeInForce(),
                order.getId()
        );

        MatchingEngine.Checkpoint checkpoint = engine.checkpoint();
        long startNanos = System.nanoTime();
        MatchingResult result;
        try {
            result = engine.submit(matchingOrder);
        } catch (RuntimeException e) {
            engine.restore(checkpoint);
            throw e;
        }
        long durationNanos = System.nanoTime() - startNanos;
        if (exchangeMetrics != null) {
            exchangeMetrics.recordMatchLatency(pair.getSymbol(), request.getSide().name(), durationNanos);
            exchangeMetrics.recordOrderPlaced(pair.getSymbol(), request.getSide().name(), request.getOrderType().name());
        }

        BigDecimal executedQuantity = BigDecimal.ZERO;
        BigDecimal totalQuoteSpent = BigDecimal.ZERO;

        BigDecimal makerFeeRate = new BigDecimal("0.0010"); // 0.10%
        BigDecimal takerFeeRate = new BigDecimal("0.0020"); // 0.20%

        try {
            for (com.shreejal.exchange.matching.Trade matched : result.getTrades()) {
                BigDecimal quantity = matched.getQuantity();
                BigDecimal executionPrice = matched.getPrice();
                BigDecimal quoteQuantity = executionPrice.multiply(quantity);

                Order buyOrder = orderRepository.findByMatchingId(matched.getBuyOrderId())
                        .orElseThrow(() -> new IllegalStateException("Buy order missing from database"));

                Order sellOrder = orderRepository.findByMatchingId(matched.getSellOrderId())
                        .orElseThrow(() -> new IllegalStateException("Sell order missing from database"));

                Order makerOrder;
                Order takerOrder;

                if (order.getMatchingId().equals(matched.getBuyOrderId())) {
                    makerOrder = sellOrder;
                    takerOrder = buyOrder;
                } else if (order.getMatchingId().equals(matched.getSellOrderId())) {
                    makerOrder = buyOrder;
                    takerOrder = sellOrder;
                } else {
                    throw new IllegalStateException("Matched trade does not involve incoming order");
                }

                BigDecimal makerFee = quoteQuantity.multiply(makerFeeRate).setScale(8, java.math.RoundingMode.HALF_UP);
                BigDecimal takerFee = quantity.multiply(takerFeeRate).setScale(8, java.math.RoundingMode.HALF_UP);

                Trade persistedTrade = new Trade();
                persistedTrade.setTradingPair(pair);
                persistedTrade.setMakerOrder(makerOrder);
                persistedTrade.setTakerOrder(takerOrder);
                persistedTrade.setPrice(executionPrice);
                persistedTrade.setQuantity(quantity);
                persistedTrade.setQuoteQuantity(quoteQuantity);
                persistedTrade.setMakerFeeAmount(makerFee);
                persistedTrade.setMakerFeeAsset(pair.getQuoteAsset());
                persistedTrade.setTakerFeeAmount(takerFee);
                persistedTrade.setTakerFeeAsset(pair.getBaseAsset());

                persistedTrade = tradeRepository.saveAndFlush(persistedTrade);

                settleTrade(buyOrder, sellOrder, pair, executionPrice, quantity, quoteQuantity, persistedTrade.getId());

                updateFilledOrder(buyOrder, quantity);
                updateFilledOrder(sellOrder, quantity);

                executedQuantity = executedQuantity.add(quantity);
                totalQuoteSpent = totalQuoteSpent.add(quoteQuantity);

                try {
                    candleAggregationService.aggregateTrade(persistedTrade);
                } catch (Exception ignored) {
                }

                if (exchangeMetrics != null) {
                    exchangeMetrics.recordTradeMatched(pair.getSymbol(), quantity.doubleValue());
                }

                saveOutboxEvent(
                        "TRADE",
                        persistedTrade.getId(),
                        "TRADE_EXECUTED",
                        Map.of(
                                "tradeId", persistedTrade.getId(),
                                "symbol", pair.getSymbol(),
                                "buyerUserId", buyOrder.getUser().getId(),
                                "sellerUserId", sellOrder.getUser().getId(),
                                "price", executionPrice,
                                "quantity", quantity,
                                "quoteQuantity", quoteQuantity
                        )
                );
            }
        } catch (RuntimeException e) {
            engine.restore(checkpoint);
            throw e;
        }

        order.setFilledQuantity(executedQuantity);
        order.setStatus(databaseStatus(result.getOrder().getStatus()));

        if (shouldReleaseReservation(request, order)) {
            releaseUnfilledReservation(order, wallet, reservedAsset, reservedAmount, executedQuantity, totalQuoteSpent);
        }

        order = orderRepository.saveAndFlush(order);

        // FIXED: Added userId, symbol
        saveOutboxEvent(
                "ORDER",
                order.getId(),
                "ORDER_UPDATED",
                Map.of(
                        "orderId", order.getId(),
                        "userId", user.getId(),
                        "symbol", pair.getSymbol(),
                        "matchingId", order.getMatchingId(),
                        "status", order.getStatus(),
                        "filledQuantity", executedQuantity
                )
        );

        return order;
    }

    private void validateRequest(PlaceOrderRequest request) {
        if (request == null) throw new IllegalArgumentException("Order request cannot be null");
        if (request.getSymbol() == null || request.getSymbol().isBlank()) throw new IllegalArgumentException("Trading pair symbol is required");
        if (request.getQuantity() == null || request.getQuantity().signum() <= 0) throw new IllegalArgumentException("Quantity must be positive");
        if (request.getSide() == null || request.getOrderType() == null || request.getTimeInForce() == null) throw new IllegalArgumentException("Side, order type, and time in force are required");

        if (request.getOrderType() == OrderType.LIMIT && (request.getPrice() == null || request.getPrice().signum() <= 0)) {
            throw new IllegalArgumentException("Limit orders require a positive price");
        }

        if (request.getOrderType() == OrderType.MARKET && request.getTimeInForce() != TimeInForce.IOC && request.getTimeInForce() != TimeInForce.FOK) {
            throw new IllegalArgumentException("Market orders must use IOC or FOK");
        }

        if (request.getOrderType() == OrderType.MARKET && request.getSide() == OrderSide.BUY && request.getPrice() != null) {
            throw new IllegalArgumentException("Market buy orders must not specify a limit price");
        }
    }

    private BigDecimal calculateReservation(PlaceOrderRequest request, MatchingEngine engine) {
        if (request.getSide() == OrderSide.SELL) {
            return request.getQuantity();
        }

        if (request.getOrderType() == OrderType.LIMIT) {
            return request.getPrice().multiply(request.getQuantity());
        }

        BigDecimal remaining = request.getQuantity();
        BigDecimal totalCost = BigDecimal.ZERO;

        for (var level : engine.getOrderBook().getAsks().entrySet()) {
            if (remaining.signum() <= 0) break;
            BigDecimal available = level.getValue().getTotalRemainingQuantity();
            BigDecimal taken = remaining.min(available);
            totalCost = totalCost.add(level.getKey().multiply(taken));
            remaining = remaining.subtract(taken);
        }

        if (totalCost.signum() <= 0) {
            throw new IllegalArgumentException("No ask-side liquidity available for market buy");
        }
        return totalCost;
    }

    private boolean shouldReleaseReservation(PlaceOrderRequest request, Order order) {
        if ("CANCELED".equals(order.getStatus()) || "REJECTED".equals(order.getStatus())) return true;
        if (request.getOrderType() == OrderType.MARKET) return true;
        return request.getTimeInForce() != TimeInForce.GTC;
    }

    private void settleTrade(Order buyOrder, Order sellOrder, TradingPair pair, BigDecimal executionPrice, BigDecimal quantity, BigDecimal quoteQuantity, Long tradeId) {
        Wallet buyerWallet = walletService.getOrCreateWallet(buyOrder.getUser().getId());
        Wallet sellerWallet = walletService.getOrCreateWallet(sellOrder.getUser().getId());

        balanceService.consumeReserved(buyerWallet, pair.getQuoteAsset(), quoteQuantity);

        if ("LIMIT".equals(buyOrder.getOrderType())) {
            BigDecimal priceImprovement = buyOrder.getPrice().subtract(executionPrice).multiply(quantity);
            if (priceImprovement.signum() > 0) {
                balanceService.unlock(buyerWallet, pair.getQuoteAsset(), priceImprovement);
            }
        }

        balanceService.consumeReserved(sellerWallet, pair.getBaseAsset(), quantity);
        balanceService.credit(buyerWallet, pair.getBaseAsset(), quantity);
        balanceService.credit(sellerWallet, pair.getQuoteAsset(), quoteQuantity);

        Account buyerQuoteAccount = getUserAccount(pair.getQuoteAsset(), buyOrder.getUser().getId());
        Account sellerQuoteAccount = getUserAccount(pair.getQuoteAsset(), sellOrder.getUser().getId());
        Account buyerBaseAccount = getUserAccount(pair.getBaseAsset(), buyOrder.getUser().getId());
        Account sellerBaseAccount = getUserAccount(pair.getBaseAsset(), sellOrder.getUser().getId());

        List<LedgerPosting> postings = new ArrayList<>();
        postings.add(new LedgerPosting(buyerQuoteAccount, LedgerEntryType.DEBIT, quoteQuantity));
        postings.add(new LedgerPosting(sellerQuoteAccount, LedgerEntryType.CREDIT, quoteQuantity));
        postings.add(new LedgerPosting(sellerBaseAccount, LedgerEntryType.DEBIT, quantity));
        postings.add(new LedgerPosting(buyerBaseAccount, LedgerEntryType.CREDIT, quantity));

        ledgerService.post(TransactionType.TRADE, "TRADE", tradeId, "Settlement for trade " + tradeId, postings);
    }

    private Account getUserAccount(Asset asset, Long userId) {
        String accountName = "USER:" + userId;
        return accountRepository.findByAssetAndName(asset, accountName).orElseGet(() -> {
            Account account = new Account();
            account.setAsset(asset);
            account.setName(accountName);
            account.setAccountType(AccountType.USER);
            return accountRepository.save(account);
        });
    }

    private void updateFilledOrder(Order order, BigDecimal quantity) {
        BigDecimal filled = order.getFilledQuantity().add(quantity);
        order.setFilledQuantity(filled);
        order.setStatus(filled.compareTo(order.getQuantity()) >= 0 ? "FILLED" : "PARTIALLY_FILLED");
        orderRepository.save(order);
    }

    private void releaseUnfilledReservation(Order order, Wallet wallet, Asset asset, BigDecimal originalReservation, BigDecimal executedQuantity, BigDecimal totalQuoteSpent) {
        BigDecimal unfilled = order.getQuantity().subtract(executedQuantity);
        if (unfilled.signum() <= 0) return;

        BigDecimal amountToUnlock;
        if ("SELL".equals(order.getSide())) {
            amountToUnlock = unfilled;
        } else if ("LIMIT".equals(order.getOrderType())) {
            amountToUnlock = order.getPrice().multiply(unfilled);
        } else {
            amountToUnlock = originalReservation.subtract(totalQuoteSpent);
        }

        if (amountToUnlock.signum() < 0) throw new IllegalStateException("Calculated reservation release is negative");
        if (amountToUnlock.signum() > 0) balanceService.unlock(wallet, asset, amountToUnlock);
    }

    private String databaseStatus(OrderStatus status) {
        return status.name().replace("CANCELLED", "CANCELED");
    }

    private void saveOutboxEvent(String aggregateType, Long aggregateId, String eventType, Map<String, ?> payload) {
        OutboxEvent event = new OutboxEvent();
        event.setAggregateType(aggregateType);
        event.setAggregateId(aggregateId);
        event.setEventType(eventType);

        try {
            Map<String, Object> mutablePayload = new HashMap<>(payload);
            long sequence = sequenceService.nextSequence(aggregateType);
            mutablePayload.put("sequence", sequence);
            event.setPayload(objectMapper.writeValueAsString(mutablePayload));
        } catch (JacksonException exception) {
            throw new IllegalStateException("Could not serialize outbox event", exception);
        }

        event.setRetryCount(0);
        outboxEventRepository.save(event);
    }

    private boolean samePrice(BigDecimal first, BigDecimal second) {
        if (first == null || second == null) return first == second;
        return first.compareTo(second) == 0;
    }

    @Transactional
    public void cancelOrder(Long userId, Long orderId, MatchingEngine engine) {
        Order order = orderRepository.findByIdWithDetails(orderId).orElseThrow(() -> new EntityNotFoundException("Order not found"));

        if (!order.getUser().getId().equals(userId)) {
            throw new IllegalArgumentException("Unauthorized to cancel this order");
        }

        if (!"NEW".equals(order.getStatus()) && !"PARTIALLY_FILLED".equals(order.getStatus())) {
            throw new IllegalArgumentException("Order cannot be canceled in its current state: " + order.getStatus());
        }

        try {
            engine.cancel(order.getMatchingId());
        } catch (IllegalArgumentException e) {
            System.out.println("WARN: Order " + order.getId() + " not found in matching engine. Proceeding with DB cancellation.");
        }

        BigDecimal unfilledQuantity = order.getQuantity().subtract(order.getFilledQuantity());

        if (unfilledQuantity.signum() > 0) {
            Wallet wallet = walletService.getOrCreateWallet(userId);
            Asset unlockAsset = order.getSide().equals("BUY") ? order.getTradingPair().getQuoteAsset() : order.getTradingPair().getBaseAsset();
            BigDecimal amountToUnlock = unfilledQuantity;

            if (order.getSide().equals("BUY") && order.getOrderType().equals("LIMIT")) {
                amountToUnlock = order.getPrice().multiply(unfilledQuantity);
            }
            balanceService.unlock(wallet, unlockAsset, amountToUnlock);
        }

        order.setStatus("CANCELED");
        orderRepository.save(order);

        // FIXED: Added userId, symbol
        saveOutboxEvent(
                "ORDER",
                order.getId(),
                "ORDER_CANCELED",
                Map.of(
                        "orderId", order.getId(),
                        "userId", userId,
                        "symbol", order.getTradingPair().getSymbol(),
                        "status", order.getStatus(),
                        "unfilledQuantity", unfilledQuantity
                )
        );
    }
}