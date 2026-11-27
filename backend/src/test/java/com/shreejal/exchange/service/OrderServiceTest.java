package com.shreejal.exchange.service;

import com.shreejal.exchange.dto.PlaceOrderRequest;
import com.shreejal.exchange.matching.MatchingEngine;
import com.shreejal.exchange.matching.MatchingEngineRegistry;
import com.shreejal.exchange.model.Order;
import com.shreejal.exchange.model.TradingPair;
import com.shreejal.exchange.model.User;
import com.shreejal.exchange.repository.OrderRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class OrderServiceTest {

    @Mock
    private OrderRepository orderRepository;

    @Mock
    private OrderTransactionService orderTransactionService;

    private MatchingEngineRegistry matchingEngineRegistry;
    private OrderService orderService;

    @BeforeEach
    void setUp() {
        matchingEngineRegistry = new MatchingEngineRegistry();
        orderService = new OrderService(orderRepository, matchingEngineRegistry, orderTransactionService);
    }

    @Test
    @DisplayName("placeOrder delegates to OrderTransactionService with symbol lock and in-memory engine")
    void placeOrder_DelegatesToTransactionService() {
        PlaceOrderRequest request = new PlaceOrderRequest();
        request.setSymbol("BTC_USDT");
        request.setSide(com.shreejal.exchange.matching.OrderSide.BUY);
        request.setOrderType(com.shreejal.exchange.matching.OrderType.LIMIT);
        request.setPrice(new BigDecimal("60000.00"));
        request.setQuantity(new BigDecimal("0.50000000"));

        Order mockOrder = new Order();
        mockOrder.setId(101L);
        mockOrder.setStatus("NEW");

        when(orderTransactionService.execute(eq(1L), eq(request), any(MatchingEngine.class)))
                .thenReturn(mockOrder);

        Order placed = orderService.placeOrder(1L, request);

        assertNotNull(placed);
        assertEquals(101L, placed.getId());
        verify(orderTransactionService, times(1))
                .execute(eq(1L), eq(request), any(MatchingEngine.class));
    }

    @Test
    @DisplayName("placeOrder normalizes symbol hyphen to underscore (e.g. BTC-USDT to BTC_USDT)")
    void placeOrder_NormalizesSymbol() {
        PlaceOrderRequest request = new PlaceOrderRequest();
        request.setSymbol("btc-usdt");
        request.setSide(com.shreejal.exchange.matching.OrderSide.SELL);
        request.setOrderType(com.shreejal.exchange.matching.OrderType.LIMIT);
        request.setPrice(new BigDecimal("61000.00"));
        request.setQuantity(new BigDecimal("1.00000000"));

        when(orderTransactionService.execute(eq(2L), eq(request), any(MatchingEngine.class)))
                .thenReturn(new Order());

        orderService.placeOrder(2L, request);

        assertEquals("BTC_USDT", request.getSymbol());
    }

    @Test
    @DisplayName("placeOrder throws when user ID is null or invalid")
    void placeOrder_InvalidUserId_ThrowsException() {
        PlaceOrderRequest request = new PlaceOrderRequest();
        request.setSymbol("BTC_USDT");

        assertThrows(IllegalArgumentException.class, () -> orderService.placeOrder(null, request));
        assertThrows(IllegalArgumentException.class, () -> orderService.placeOrder(-5L, request));
    }

    @Test
    @DisplayName("cancelOrder invokes OrderTransactionService cancelOrder with in-memory engine")
    void cancelOrder_Success() {
        User user = new User();
        user.setId(1L);

        TradingPair pair = new TradingPair();
        pair.setSymbol("BTC_USDT");

        Order order = new Order();
        order.setId(55L);
        order.setUser(user);
        order.setTradingPair(pair);

        when(orderRepository.findByIdWithDetails(55L)).thenReturn(Optional.of(order));

        orderService.cancelOrder(1L, 55L);

        verify(orderTransactionService, times(1))
                .cancelOrder(eq(1L), eq(55L), any(MatchingEngine.class));
    }

    @Test
    @DisplayName("cancelOrder throws if user is not order owner")
    void cancelOrder_UnauthorizedUser_ThrowsException() {
        User user = new User();
        user.setId(1L);

        Order order = new Order();
        order.setId(55L);
        order.setUser(user);

        when(orderRepository.findByIdWithDetails(55L)).thenReturn(Optional.of(order));

        assertThrows(IllegalArgumentException.class, () -> orderService.cancelOrder(999L, 55L));
        verify(orderTransactionService, never()).cancelOrder(any(), any(), any());
    }
}
