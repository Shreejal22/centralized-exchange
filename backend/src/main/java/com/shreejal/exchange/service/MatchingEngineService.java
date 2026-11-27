package com.shreejal.exchange.service;

import com.fasterxml.jackson.core.JacksonException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.shreejal.exchange.dto.BalanceResponse;
import com.shreejal.exchange.model.*;
import com.shreejal.exchange.repository.*;
import jakarta.persistence.EntityNotFoundException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.*;

@Slf4j
@Service
public class MatchingEngineService {

    private final OrderRepository orderRepository;
    private final TradeRepository tradeRepository;
    private final WalletRepository walletRepository;
    private final BalanceRepository balanceRepository;
    private final BalanceService balanceService;
    private final LedgerService ledgerService;
    private final AccountRepository accountRepository;
    private final SimpMessagingTemplate messagingTemplate;
    private final OutboxEventRepository outboxEventRepository;
    private final SequenceService sequenceService;
    private final ObjectMapper objectMapper;
    private final CandleAggregationService candleAggregationService;

    public static final BigDecimal MAKER_FEE_RATE = new BigDecimal("0.0010"); // 0.10%
    public static final BigDecimal TAKER_FEE_RATE = new BigDecimal("0.0020"); // 0.20%

    public MatchingEngineService(
            OrderRepository orderRepository,
            TradeRepository tradeRepository,
            WalletRepository walletRepository,
            BalanceRepository balanceRepository,
            BalanceService balanceService,
            LedgerService ledgerService,
            AccountRepository accountRepository,
            SimpMessagingTemplate messagingTemplate,
            OutboxEventRepository outboxEventRepository,
            SequenceService sequenceService,
            ObjectMapper objectMapper,
            CandleAggregationService candleAggregationService
    ) {
        this.orderRepository = orderRepository;
        this.tradeRepository = tradeRepository;
        this.walletRepository = walletRepository;
        this.balanceRepository = balanceRepository;
        this.balanceService = balanceService;
        this.ledgerService = ledgerService;
        this.accountRepository = accountRepository;
        this.messagingTemplate = messagingTemplate;
        this.outboxEventRepository = outboxEventRepository;
        this.sequenceService = sequenceService;
        this.objectMapper = objectMapper;
        this.candleAggregationService = candleAggregationService;
    }

    @Transactional
    public List<Trade> matchOrder(Order incomingOrder) {
        if (incomingOrder == null || !"LIMIT".equalsIgnoreCase(incomingOrder.getOrderType())) {
            return Collections.emptyList();
        }

        if (!"NEW".equalsIgnoreCase(incomingOrder.getStatus()) && !"PARTIALLY_FILLED".equalsIgnoreCase(incomingOrder.getStatus())) {
            return Collections.emptyList();
        }

        TradingPair pair = incomingOrder.getTradingPair();
        Long incomingUserId = incomingOrder.getUser().getId();
        BigDecimal incomingPrice = incomingOrder.getPrice();

        BigDecimal incomingRemaining = incomingOrder.getQuantity().subtract(incomingOrder.getFilledQuantity());
        if (incomingRemaining.signum() <= 0) {
            return Collections.emptyList();
        }

        // Query crossing orders on opposite side of book from DB
        List<Order> crossingOrders;
        if ("BUY".equalsIgnoreCase(incomingOrder.getSide())) {
            crossingOrders = new ArrayList<>(orderRepository.findCrossingAsks(pair.getSymbol(), incomingPrice, incomingUserId));
        } else if ("SELL".equalsIgnoreCase(incomingOrder.getSide())) {
            crossingOrders = new ArrayList<>(orderRepository.findCrossingBids(pair.getSymbol(), incomingPrice, incomingUserId));
        } else {
            return Collections.emptyList();
        }

        List<Trade> executedTrades = new ArrayList<>();
        Set<Long> affectedUserIds = new HashSet<>();
        affectedUserIds.add(incomingUserId);

        for (Order restingOrder : crossingOrders) {
            if (incomingRemaining.signum() <= 0) {
                break;
            }

            // Self-trade prevention (buyerId == sellerId check)
            if (restingOrder.getUser().getId().equals(incomingUserId)) {
                log.info("Skipping self-trade for order {} against resting order {}", incomingOrder.getId(), restingOrder.getId());
                continue;
            }

            BigDecimal restingRemaining = restingOrder.getQuantity().subtract(restingOrder.getFilledQuantity());
            if (restingRemaining.signum() <= 0) {
                continue;
            }

            BigDecimal tradeQuantity = incomingRemaining.min(restingRemaining);
            // Resting maker price is the execution price
            BigDecimal tradePrice = restingOrder.getPrice();
            BigDecimal quoteQuantity = tradePrice.multiply(tradeQuantity);

            Order buyerOrder = "BUY".equalsIgnoreCase(incomingOrder.getSide()) ? incomingOrder : restingOrder;
            Order sellerOrder = "SELL".equalsIgnoreCase(incomingOrder.getSide()) ? incomingOrder : restingOrder;

            boolean buyerIsTaker = "BUY".equalsIgnoreCase(incomingOrder.getSide());
            BigDecimal buyerFeeRate = buyerIsTaker ? TAKER_FEE_RATE : MAKER_FEE_RATE;
            BigDecimal sellerFeeRate = buyerIsTaker ? MAKER_FEE_RATE : TAKER_FEE_RATE;

            BigDecimal buyerFee = tradeQuantity.multiply(buyerFeeRate).setScale(8, java.math.RoundingMode.HALF_UP);
            BigDecimal sellerFee = quoteQuantity.multiply(sellerFeeRate).setScale(8, java.math.RoundingMode.HALF_UP);

            // 1. Create and persist Trade entity
            Trade trade = new Trade();
            trade.setTradingPair(pair);
            trade.setMakerOrder(restingOrder);
            trade.setTakerOrder(incomingOrder);
            trade.setPrice(tradePrice);
            trade.setQuantity(tradeQuantity);
            trade.setQuoteQuantity(quoteQuantity);

            if (buyerIsTaker) {
                trade.setTakerFeeAmount(buyerFee);
                trade.setTakerFeeAsset(pair.getBaseAsset());
                trade.setMakerFeeAmount(sellerFee);
                trade.setMakerFeeAsset(pair.getQuoteAsset());
            } else {
                trade.setMakerFeeAmount(buyerFee);
                trade.setMakerFeeAsset(pair.getBaseAsset());
                trade.setTakerFeeAmount(sellerFee);
                trade.setTakerFeeAsset(pair.getQuoteAsset());
            }

            trade = tradeRepository.saveAndFlush(trade);
            executedTrades.add(trade);

            // 2. Update filled quantities and statuses of both orders
            updateFilledOrder(incomingOrder, tradeQuantity);
            updateFilledOrder(restingOrder, tradeQuantity);
            incomingRemaining = incomingRemaining.subtract(tradeQuantity);

            // 3. Settle balances for both users (reserved -> available exchange minus fee)
            settleBalances(buyerOrder, sellerOrder, pair, tradePrice, tradeQuantity, quoteQuantity, buyerFee, sellerFee);
            affectedUserIds.add(restingOrder.getUser().getId());

            // 4. Settle double-entry ledger entries with fee revenue credits
            try {
                settleLedger(buyerOrder, sellerOrder, pair, tradeQuantity, quoteQuantity, buyerFee, sellerFee, trade.getId());
            } catch (Exception e) {
                log.warn("Ledger posting warning for trade {}: {}", trade.getId(), e.getMessage());
            }

            // 5. Aggregate trade into OHLCV candles
            try {
                candleAggregationService.aggregateTrade(trade);
            } catch (Exception e) {
                log.warn("Candle aggregation warning for trade {}: {}", trade.getId(), e.getMessage());
            }

            // 6. Publish TradeEvent via Outbox and direct WebSocket
            publishTradeEvent(trade, pair, tradePrice, tradeQuantity, quoteQuantity, buyerOrder, sellerOrder, restingOrder);
        }

        // Broadcast updated balances to WebSocket for all affected users
        for (Long userId : affectedUserIds) {
            broadcastUserBalances(userId);
        }

        return executedTrades;
    }

    private void updateFilledOrder(Order order, BigDecimal tradeQuantity) {
        BigDecimal newFilled = order.getFilledQuantity().add(tradeQuantity);
        order.setFilledQuantity(newFilled);
        if (newFilled.compareTo(order.getQuantity()) >= 0) {
            order.setStatus("FILLED");
        } else {
            order.setStatus("PARTIALLY_FILLED");
        }
        orderRepository.saveAndFlush(order);

        Map<String, Object> payload = new HashMap<>();
        payload.put("orderId", order.getId());
        payload.put("userId", order.getUser().getId());
        payload.put("symbol", order.getTradingPair().getSymbol());
        if (order.getMatchingId() != null) {
            payload.put("matchingId", order.getMatchingId());
        }
        payload.put("status", order.getStatus());
        payload.put("filledQuantity", newFilled);

        saveOutboxEvent(
                "ORDER",
                order.getId(),
                "ORDER_UPDATED",
                payload
        );
    }

    private void settleBalances(
            Order buyerOrder,
            Order sellerOrder,
            TradingPair pair,
            BigDecimal tradePrice,
            BigDecimal tradeQuantity,
            BigDecimal quoteQuantity,
            BigDecimal buyerFee,
            BigDecimal sellerFee
    ) {
        Long buyerUserId = buyerOrder.getUser().getId();
        Long sellerUserId = sellerOrder.getUser().getId();

        Wallet buyerWallet = walletRepository.findByUser_IdForUpdate(buyerUserId)
                .orElseThrow(() -> new EntityNotFoundException("Buyer wallet not found: " + buyerUserId));
        Wallet sellerWallet = walletRepository.findByUser_IdForUpdate(sellerUserId)
                .orElseThrow(() -> new EntityNotFoundException("Seller wallet not found: " + sellerUserId));

        // Buyer balances:
        // Reserved quote (USDT) is consumed. If buyer's limit price > tradePrice, difference is refunded to available USDT.
        BigDecimal buyerReservedQuote = buyerOrder.getPrice().multiply(tradeQuantity);
        BigDecimal priceImprovement = buyerReservedQuote.subtract(quoteQuantity);

        Balance buyerQuoteBalance = balanceRepository.findByWalletAndAssetForUpdate(buyerWallet, pair.getQuoteAsset())
                .orElseThrow(() -> new EntityNotFoundException("Buyer quote balance not found"));
        Balance buyerBaseBalance = balanceRepository.findByWalletAndAssetForUpdate(buyerWallet, pair.getBaseAsset())
                .orElseGet(() -> balanceService.initialise(buyerWallet, pair.getBaseAsset()));

        buyerQuoteBalance.setReserved(buyerQuoteBalance.getReserved().subtract(buyerReservedQuote));
        if (priceImprovement.signum() > 0) {
            buyerQuoteBalance.setAvailable(buyerQuoteBalance.getAvailable().add(priceImprovement));
        }

        BigDecimal netBuyerBase = tradeQuantity.subtract(buyerFee);
        buyerBaseBalance.setAvailable(buyerBaseBalance.getAvailable().add(netBuyerBase));

        balanceRepository.saveAndFlush(buyerQuoteBalance);
        balanceRepository.saveAndFlush(buyerBaseBalance);

        // Seller balances:
        // Reserved base asset (BTC) is consumed. Available quote asset (USDT) is credited minus fee.
        Balance sellerBaseBalance = balanceRepository.findByWalletAndAssetForUpdate(sellerWallet, pair.getBaseAsset())
                .orElseThrow(() -> new EntityNotFoundException("Seller base balance not found"));
        Balance sellerQuoteBalance = balanceRepository.findByWalletAndAssetForUpdate(sellerWallet, pair.getQuoteAsset())
                .orElseGet(() -> balanceService.initialise(sellerWallet, pair.getQuoteAsset()));

        sellerBaseBalance.setReserved(sellerBaseBalance.getReserved().subtract(tradeQuantity));
        BigDecimal netSellerQuote = quoteQuantity.subtract(sellerFee);
        sellerQuoteBalance.setAvailable(sellerQuoteBalance.getAvailable().add(netSellerQuote));

        balanceRepository.saveAndFlush(sellerBaseBalance);
        balanceRepository.saveAndFlush(sellerQuoteBalance);
    }

    private void settleLedger(
            Order buyerOrder,
            Order sellerOrder,
            TradingPair pair,
            BigDecimal quantity,
            BigDecimal quoteQuantity,
            BigDecimal buyerFee,
            BigDecimal sellerFee,
            Long tradeId
    ) {
        Account buyerQuoteAccount = getUserAccount(pair.getQuoteAsset(), buyerOrder.getUser().getId());
        Account sellerQuoteAccount = getUserAccount(pair.getQuoteAsset(), sellerOrder.getUser().getId());
        Account buyerBaseAccount = getUserAccount(pair.getBaseAsset(), buyerOrder.getUser().getId());
        Account sellerBaseAccount = getUserAccount(pair.getBaseAsset(), sellerOrder.getUser().getId());
        Account systemFeeQuoteAccount = getSystemFeeAccount(pair.getQuoteAsset());
        Account systemFeeBaseAccount = getSystemFeeAccount(pair.getBaseAsset());

        List<LedgerPosting> postings = new ArrayList<>();
        // Quote asset (USDT) balanced debit/credit
        postings.add(new LedgerPosting(buyerQuoteAccount, LedgerEntryType.DEBIT, quoteQuantity));
        postings.add(new LedgerPosting(sellerQuoteAccount, LedgerEntryType.CREDIT, quoteQuantity.subtract(sellerFee)));
        if (sellerFee.signum() > 0) {
            postings.add(new LedgerPosting(systemFeeQuoteAccount, LedgerEntryType.CREDIT, sellerFee));
        }

        // Base asset (BTC) balanced debit/credit
        postings.add(new LedgerPosting(sellerBaseAccount, LedgerEntryType.DEBIT, quantity));
        postings.add(new LedgerPosting(buyerBaseAccount, LedgerEntryType.CREDIT, quantity.subtract(buyerFee)));
        if (buyerFee.signum() > 0) {
            postings.add(new LedgerPosting(systemFeeBaseAccount, LedgerEntryType.CREDIT, buyerFee));
        }

        ledgerService.post(TransactionType.TRADE, "TRADE", tradeId, "Settlement for trade " + tradeId, postings);
    }

    private Account getSystemFeeAccount(Asset asset) {
        String accountName = "SYSTEM:FEE_REVENUE";
        return accountRepository.findByAssetAndName(asset, accountName).orElseGet(() -> {
            Account account = new Account();
            account.setAsset(asset);
            account.setName(accountName);
            account.setAccountType(AccountType.REVENUE);
            return accountRepository.save(account);
        });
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

    private void publishTradeEvent(
            Trade trade,
            TradingPair pair,
            BigDecimal tradePrice,
            BigDecimal tradeQuantity,
            BigDecimal quoteQuantity,
            Order buyerOrder,
            Order sellerOrder,
            Order restingOrder
    ) {
        String symbol = pair.getSymbol();
        Map<String, Object> payloadMap = new HashMap<>();
        payloadMap.put("id", trade.getId());
        payloadMap.put("tradeId", trade.getId());
        payloadMap.put("symbol", symbol);
        payloadMap.put("buyerUserId", buyerOrder.getUser().getId());
        payloadMap.put("sellerUserId", sellerOrder.getUser().getId());
        payloadMap.put("price", tradePrice);
        payloadMap.put("quantity", tradeQuantity);
        payloadMap.put("size", tradeQuantity);
        payloadMap.put("quoteQuantity", quoteQuantity);
        payloadMap.put("side", restingOrder.getSide());
        payloadMap.put("makerOrderId", restingOrder.getId());
        payloadMap.put("takerOrderId", trade.getTakerOrder().getId());
        payloadMap.put("executedAt", trade.getExecutedAt() != null ? trade.getExecutedAt().toString() : java.time.Instant.now().toString());

        long sequence = sequenceService.nextSequence("market:" + symbol);
        payloadMap.put("sequence", sequence);

        // 1. Outbox Event (RabbitMQ -> WebSocketBridge)
        saveOutboxEvent("TRADE", trade.getId(), "TRADE_EXECUTED", payloadMap);

        // 2. Direct WebSocket broadcast to RecentTrades topics (supporting both BTC_USDT and BTC-USDT)
        try {
            messagingTemplate.convertAndSend("/topic/market." + symbol + ".trades", payloadMap);
            messagingTemplate.convertAndSend("/topic/market." + symbol.replace("_", "-") + ".trades", payloadMap);
            log.info("Broadcast trade {} (seq: {}) to /topic/market.{}.trades", trade.getId(), sequence, symbol);

            // 3. Broadcast ticker update so Market Header updates live
            Map<String, Object> tickerMap = new HashMap<>();
            tickerMap.put("symbol", symbol);
            tickerMap.put("price", tradePrice);
            tickerMap.put("change24h", "0.00");
            tickerMap.put("high24h", tradePrice);
            tickerMap.put("low24h", tradePrice);
            tickerMap.put("volume24h", tradeQuantity.toPlainString());
            tickerMap.put("sequence", sequence);

            messagingTemplate.convertAndSend("/topic/market." + symbol + ".ticker", tickerMap);
            messagingTemplate.convertAndSend("/topic/market." + symbol.replace("_", "-") + ".ticker", tickerMap);
        } catch (Exception e) {
            log.error("Failed to broadcast trade/ticker event via WebSocket", e);
        }
    }

    public void broadcastUserBalances(Long userId) {
        try {
            List<Balance> balances = balanceRepository.findByWalletUserId(userId);
            List<BalanceResponse> response = balances.stream()
                    .map(b -> new BalanceResponse(
                            b.getAsset().getSymbol(),
                            b.getAvailable(),
                            b.getReserved(),
                            b.getAvailable().add(b.getReserved())
                    ))
                    .toList();

            messagingTemplate.convertAndSend("/topic/user.balances", response);
            messagingTemplate.convertAndSend("/topic/user." + userId + ".balances", response);
            log.info("Broadcast user {} balances: {}", userId, response);
        } catch (Exception e) {
            log.error("Failed to broadcast user balances for user {}", userId, e);
        }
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
}
