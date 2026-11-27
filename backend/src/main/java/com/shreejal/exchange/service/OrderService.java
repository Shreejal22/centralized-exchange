package com.shreejal.exchange.service;

import com.fasterxml.jackson.core.JacksonException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.shreejal.exchange.dto.OrderResponse;
import com.shreejal.exchange.dto.PlaceOrderRequest;
import com.shreejal.exchange.exception.InsufficientBalanceException;
import com.shreejal.exchange.matching.OrderSide;
import com.shreejal.exchange.matching.OrderType;
import com.shreejal.exchange.model.*;
import com.shreejal.exchange.repository.*;
import jakarta.persistence.EntityNotFoundException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.*;

@Slf4j
@Service
public class OrderService {

    private final OrderRepository orderRepository;
    private final com.shreejal.exchange.matching.MatchingEngineRegistry matchingEngineRegistry;
    private final OrderTransactionService orderTransactionService;

    public OrderService(
            OrderRepository orderRepository,
            com.shreejal.exchange.matching.MatchingEngineRegistry matchingEngineRegistry,
            OrderTransactionService orderTransactionService
    ) {
        this.orderRepository = orderRepository;
        this.matchingEngineRegistry = matchingEngineRegistry;
        this.orderTransactionService = orderTransactionService;
    }

    public Order placeOrder(Long userId, PlaceOrderRequest request) {
        if (userId == null || userId <= 0) {
            throw new IllegalArgumentException("A valid user ID is required");
        }
        if (request == null) {
            throw new IllegalArgumentException("Order request cannot be null");
        }

        String symbol = request.getSymbol();
        if (symbol == null || symbol.isBlank()) {
            throw new IllegalArgumentException("Trading pair symbol is required");
        }
        symbol = symbol.replace("-", "_").toUpperCase();
        request.setSymbol(symbol);

        com.shreejal.exchange.matching.MatchingEngine engine = matchingEngineRegistry.getOrCreate(symbol);
        java.util.concurrent.locks.ReentrantLock lock = matchingEngineRegistry.lockFor(symbol);
        lock.lock();
        try {
            return orderTransactionService.execute(userId, request, engine);
        } finally {
            lock.unlock();
        }
    }

    public Page<OrderResponse> getOpenOrders(Long userId, Pageable pageable) {
        List<String> openStatuses = List.of("NEW", "PARTIALLY_FILLED");
        return orderRepository
                .findByUser_IdAndStatusIn(userId, openStatuses, pageable)
                .map(OrderResponse::from);
    }

    public Page<OrderResponse> getOrderHistory(Long userId, Pageable pageable) {
        List<String> historyStatuses = List.of("FILLED", "CANCELED", "REJECTED");
        return orderRepository
                .findByUser_IdAndStatusIn(userId, historyStatuses, pageable)
                .map(OrderResponse::from);
    }

    public void cancelOrder(Long userId, Long orderId) {
        Order order = orderRepository.findByIdWithDetails(orderId)
                .orElseThrow(() -> new IllegalArgumentException("Order not found"));

        if (!order.getUser().getId().equals(userId)) {
            throw new IllegalArgumentException("Unauthorized to cancel this order");
        }

        String symbol = order.getTradingPair().getSymbol();
        com.shreejal.exchange.matching.MatchingEngine engine = matchingEngineRegistry.getOrCreate(symbol);
        java.util.concurrent.locks.ReentrantLock lock = matchingEngineRegistry.lockFor(symbol);
        lock.lock();
        try {
            orderTransactionService.cancelOrder(userId, orderId, engine);
        } finally {
            lock.unlock();
        }
    }
}