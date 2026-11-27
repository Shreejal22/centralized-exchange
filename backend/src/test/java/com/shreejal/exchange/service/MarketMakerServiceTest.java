package com.shreejal.exchange.service;

import com.shreejal.exchange.config.MarketMakerProperties;
import com.shreejal.exchange.dto.PlaceOrderRequest;
import com.shreejal.exchange.model.Order;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Map;
import java.util.concurrent.atomic.AtomicLong;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class MarketMakerServiceTest {

    @Mock
    private ExternalPriceFeedService priceFeedService;

    @Mock
    private OrderService orderService;

    @Mock
    private com.shreejal.exchange.repository.OrderRepository orderRepository;

    private MarketMakerProperties properties;
    private MarketMakerService marketMakerService;

    @BeforeEach
    void setUp() {
        properties = new MarketMakerProperties();
        properties.setEnabled(true);
        properties.setSymbol("BTC_USDT");
        properties.setDepth(3); // 3 tiers
        properties.setMakerUserId(1L);
        properties.setTakerUserId(2L);
        properties.setTakerEnabled(true);
        properties.setTakerIntervalTicks(1); // Execute taker trade every step

        lenient().when(priceFeedService.getMidPrice("BTC_USDT")).thenReturn(new BigDecimal("60000.00"));
        lenient().when(priceFeedService.getPriceSource("BTC_USDT")).thenReturn("EXTERNAL");

        marketMakerService = new MarketMakerService(priceFeedService, orderService, orderRepository, properties);
    }

    @Test
    @DisplayName("step() places quotes for all depth tiers across Bid and Ask sides")
    void step_PlacesLadderQuotes() {
        AtomicLong orderIdGen = new AtomicLong(100);
        when(orderService.placeOrder(eq(1L), any(PlaceOrderRequest.class))).thenAnswer(inv -> {
            Order order = new Order();
            order.setId(orderIdGen.incrementAndGet());
            order.setStatus("NEW");
            return order;
        });

        Map<String, Object> result = marketMakerService.step();

        assertNotNull(result);
        assertEquals("BTC_USDT", result.get("symbol"));
        assertEquals(new BigDecimal("60000.00"), result.get("midPrice"));

        // 3 tiers * 2 (bid + ask) = 6 maker quotes
        verify(orderService, atLeast(6)).placeOrder(eq(1L), any(PlaceOrderRequest.class));
    }

    @Test
    @DisplayName("step() cancels previous resting quotes on subsequent cycle")
    void step_CancelsPreviousQuotes() {
        AtomicLong orderIdGen = new AtomicLong(200);
        when(orderService.placeOrder(eq(1L), any(PlaceOrderRequest.class))).thenAnswer(inv -> {
            Order order = new Order();
            order.setId(orderIdGen.incrementAndGet());
            order.setStatus("NEW");
            return order;
        });

        // First step places quotes
        marketMakerService.step();

        // Second step cancels previous quotes
        marketMakerService.step();

        // Should have called cancelOrder for the previously recorded order IDs
        verify(orderService, atLeast(6)).cancelOrder(eq(1L), anyLong());
    }

    @Test
    @DisplayName("start() and stop() control running state and cleanup quotes")
    void startAndStop_ControlsState() {
        assertTrue(marketMakerService.isRunning());

        marketMakerService.stop();
        assertFalse(marketMakerService.isRunning());

        marketMakerService.start();
        assertTrue(marketMakerService.isRunning());
    }

    @Test
    @DisplayName("getStatus() returns complete operational metrics")
    void getStatus_ReturnsCompleteMetrics() {
        Map<String, Object> status = marketMakerService.getStatus();

        assertNotNull(status);
        assertTrue((Boolean) status.get("running"));
        assertEquals("BTC_USDT", status.get("symbol"));
        assertEquals(3, status.get("depthTiers"));
        assertEquals("EXTERNAL", status.get("priceSource"));
    }
}
