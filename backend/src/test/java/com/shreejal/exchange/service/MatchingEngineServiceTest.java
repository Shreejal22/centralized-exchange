package com.shreejal.exchange.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.shreejal.exchange.model.*;
import com.shreejal.exchange.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.messaging.simp.SimpMessagingTemplate;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class MatchingEngineServiceTest {

    @Mock private OrderRepository orderRepository;
    @Mock private TradeRepository tradeRepository;
    @Mock private WalletRepository walletRepository;
    @Mock private BalanceRepository balanceRepository;
    @Mock private BalanceService balanceService;
    @Mock private LedgerService ledgerService;
    @Mock private AccountRepository accountRepository;
    @Mock private SimpMessagingTemplate messagingTemplate;
    @Mock private OutboxEventRepository outboxEventRepository;
    @Mock private SequenceService sequenceService;
    @Mock private CandleAggregationService candleAggregationService;

    private MatchingEngineService matchingEngineService;
    private final ObjectMapper objectMapper = new ObjectMapper();

    private User buyer;
    private User seller;
    private Wallet buyerWallet;
    private Wallet sellerWallet;
    private Asset btc;
    private Asset usdt;
    private TradingPair pair;

    @BeforeEach
    void setUp() {
        matchingEngineService = new MatchingEngineService(
                orderRepository,
                tradeRepository,
                walletRepository,
                balanceRepository,
                balanceService,
                ledgerService,
                accountRepository,
                messagingTemplate,
                outboxEventRepository,
                sequenceService,
                objectMapper,
                candleAggregationService
        );

        buyer = new User();
        buyer.setId(1L);
        buyer.setUsername("buyer");

        seller = new User();
        seller.setId(2L);
        seller.setUsername("seller");

        buyerWallet = new Wallet();
        buyerWallet.setId(1L);
        buyerWallet.setUser(buyer);

        sellerWallet = new Wallet();
        sellerWallet.setId(2L);
        sellerWallet.setUser(seller);

        btc = new Asset();
        btc.setId(1L);
        btc.setSymbol("BTC");

        usdt = new Asset();
        usdt.setId(2L);
        usdt.setSymbol("USDT");

        pair = new TradingPair();
        pair.setId(1L);
        pair.setSymbol("BTC_USDT");
        pair.setBaseAsset(btc);
        pair.setQuoteAsset(usdt);
    }

    @Test
    @DisplayName("Self-Trade Prevention: Orders between the same user do not execute")
    void selfTradePrevention() {
        Order sellOrder = new Order();
        sellOrder.setId(10L);
        sellOrder.setUser(buyer); // Same user as incoming buyer
        sellOrder.setTradingPair(pair);
        sellOrder.setSide("SELL");
        sellOrder.setOrderType("LIMIT");
        sellOrder.setPrice(new BigDecimal("60000.00"));
        sellOrder.setQuantity(new BigDecimal("0.50"));
        sellOrder.setFilledQuantity(BigDecimal.ZERO);
        sellOrder.setStatus("NEW");

        Order buyOrder = new Order();
        buyOrder.setId(11L);
        buyOrder.setUser(buyer); // Same user
        buyOrder.setTradingPair(pair);
        buyOrder.setSide("BUY");
        buyOrder.setOrderType("LIMIT");
        buyOrder.setPrice(new BigDecimal("60000.00"));
        buyOrder.setQuantity(new BigDecimal("0.50"));
        buyOrder.setFilledQuantity(BigDecimal.ZERO);
        buyOrder.setStatus("NEW");

        when(orderRepository.findCrossingAsks(eq(pair.getSymbol()), any(BigDecimal.class), eq(buyer.getId())))
                .thenReturn(List.of()); // Self-trades filtered out by repository

        List<Trade> trades = matchingEngineService.matchOrder(buyOrder);

        assertTrue(trades.isEmpty());
        verify(tradeRepository, never()).saveAndFlush(any());
    }

    @Test
    @DisplayName("Execution: Maker and Taker fees are calculated and applied correctly")
    void makerTakerFeeExecution() {
        Order restingAsk = new Order();
        restingAsk.setId(10L);
        restingAsk.setUser(seller);
        restingAsk.setTradingPair(pair);
        restingAsk.setSide("SELL");
        restingAsk.setOrderType("LIMIT");
        restingAsk.setPrice(new BigDecimal("60000.00"));
        restingAsk.setQuantity(new BigDecimal("1.00"));
        restingAsk.setFilledQuantity(BigDecimal.ZERO);
        restingAsk.setStatus("NEW");

        Order incomingBid = new Order();
        incomingBid.setId(11L);
        incomingBid.setUser(buyer);
        incomingBid.setTradingPair(pair);
        incomingBid.setSide("BUY");
        incomingBid.setOrderType("LIMIT");
        incomingBid.setPrice(new BigDecimal("60000.00"));
        incomingBid.setQuantity(new BigDecimal("1.00"));
        incomingBid.setFilledQuantity(BigDecimal.ZERO);
        incomingBid.setStatus("NEW");

        when(orderRepository.findCrossingAsks(pair.getSymbol(), incomingBid.getPrice(), buyer.getId()))
                .thenReturn(List.of(restingAsk));

        when(tradeRepository.saveAndFlush(any(Trade.class))).thenAnswer(invocation -> {
            Trade t = invocation.getArgument(0);
            t.setId(100L);
            return t;
        });

        // Wallets
        when(walletRepository.findByUser_IdForUpdate(buyer.getId())).thenReturn(Optional.of(buyerWallet));
        when(walletRepository.findByUser_IdForUpdate(seller.getId())).thenReturn(Optional.of(sellerWallet));

        // Buyer balances (USDT reserved 60,000; BTC available 0)
        Balance buyerUsdt = new Balance();
        buyerUsdt.setWallet(buyerWallet);
        buyerUsdt.setAsset(usdt);
        buyerUsdt.setAvailable(BigDecimal.ZERO);
        buyerUsdt.setReserved(new BigDecimal("60000.00"));

        Balance buyerBtc = new Balance();
        buyerBtc.setWallet(buyerWallet);
        buyerBtc.setAsset(btc);
        buyerBtc.setAvailable(BigDecimal.ZERO);
        buyerBtc.setReserved(BigDecimal.ZERO);

        when(balanceRepository.findByWalletAndAssetForUpdate(buyerWallet, usdt)).thenReturn(Optional.of(buyerUsdt));
        when(balanceRepository.findByWalletAndAssetForUpdate(buyerWallet, btc)).thenReturn(Optional.of(buyerBtc));

        // Seller balances (BTC reserved 1.0; USDT available 0)
        Balance sellerBtc = new Balance();
        sellerBtc.setWallet(sellerWallet);
        sellerBtc.setAsset(btc);
        sellerBtc.setAvailable(BigDecimal.ZERO);
        sellerBtc.setReserved(new BigDecimal("1.00"));

        Balance sellerUsdt = new Balance();
        sellerUsdt.setWallet(sellerWallet);
        sellerUsdt.setAsset(usdt);
        sellerUsdt.setAvailable(BigDecimal.ZERO);
        sellerUsdt.setReserved(BigDecimal.ZERO);

        when(balanceRepository.findByWalletAndAssetForUpdate(sellerWallet, btc)).thenReturn(Optional.of(sellerBtc));
        when(balanceRepository.findByWalletAndAssetForUpdate(sellerWallet, usdt)).thenReturn(Optional.of(sellerUsdt));

        when(sequenceService.nextSequence(anyString())).thenReturn(1L);

        List<Trade> trades = matchingEngineService.matchOrder(incomingBid);

        assertEquals(1, trades.size());
        Trade trade = trades.getFirst();

        // 1 BTC @ 60,000 USDT
        // Buyer is Taker -> Taker fee = 1.00 * 0.0020 = 0.00200000 BTC
        // Seller is Maker -> Maker fee = 60,000 * 0.0010 = 60.00000000 USDT
        assertEquals(new BigDecimal("0.00200000"), trade.getTakerFeeAmount());
        assertEquals(new BigDecimal("60.00000000"), trade.getMakerFeeAmount());

        // Net Buyer received = 1.00 - 0.0020 = 0.99800000 BTC
        assertEquals(new BigDecimal("0.99800000"), buyerBtc.getAvailable());

        // Net Seller received = 60,000 - 60 = 59940.00000000 USDT
        assertEquals(new BigDecimal("59940.00000000"), sellerUsdt.getAvailable());

        // Both orders fully filled
        assertEquals("FILLED", incomingBid.getStatus());
        assertEquals("FILLED", restingAsk.getStatus());

        // Verified candle aggregation triggered
        verify(candleAggregationService, times(1)).aggregateTrade(any(Trade.class));
    }
}
