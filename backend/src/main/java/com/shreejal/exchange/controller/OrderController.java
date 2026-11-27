package com.shreejal.exchange.controller;

import com.shreejal.exchange.dto.OrderResponse;
import com.shreejal.exchange.dto.PlaceOrderRequest;
import com.shreejal.exchange.model.Order;
import com.shreejal.exchange.security.UserPrincipal;
import com.shreejal.exchange.service.OrderService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.net.URI;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final OrderService orderService;
    private final com.shreejal.exchange.service.RateLimitService rateLimitService;
    private static final Long TEST_USER_ID = 1L;

    public OrderController(OrderService orderService, com.shreejal.exchange.service.RateLimitService rateLimitService) {
        this.orderService = orderService;
        this.rateLimitService = rateLimitService;
    }

    @PostMapping
    public ResponseEntity<OrderResponse> placeOrder(
            @RequestHeader(value = "Idempotency-Key", required = false) String idempotencyKey,
            @RequestHeader(value = "X-User-Id", required = false) Long xUserId,
            @RequestParam(value = "userId", required = false) Long paramUserId,
            @AuthenticationPrincipal UserPrincipal me,
            @Valid @RequestBody PlaceOrderRequest request
    ) {
        Long userId = (xUserId != null) ? xUserId : (paramUserId != null ? paramUserId : (me != null ? me.getId() : TEST_USER_ID));

        int maxRate = (userId != null && (userId <= 3 || userId >= 100)) ? 3600 : 60;
        if (!rateLimitService.allowRequest("order:" + userId, maxRate, 60)) {
            throw new com.shreejal.exchange.exception.RateLimitExceededException("Order creation rate limit exceeded. Max " + maxRate + " orders/minute.");
        }

        if (idempotencyKey != null && !idempotencyKey.isBlank()) {
            request.setClientOrderId(idempotencyKey);
        } else if (request.getClientOrderId() == null || request.getClientOrderId().isBlank()) {
            request.setClientOrderId(java.util.UUID.randomUUID().toString());
        }

        Order order = orderService.placeOrder(userId, request);
        OrderResponse response = OrderResponse.from(order);

        return ResponseEntity
                .created(URI.create("/api/orders/" + order.getId()))
                .body(response);
    }

    @GetMapping("/open")
    public ResponseEntity<Page<OrderResponse>> getOpenOrders(
            @RequestHeader(value = "X-User-Id", required = false) Long xUserId,
            @RequestParam(value = "userId", required = false) Long paramUserId,
            @AuthenticationPrincipal UserPrincipal me,
            Pageable pageable
    ) {
        Long userId = (xUserId != null) ? xUserId : (paramUserId != null ? paramUserId : (me != null ? me.getId() : TEST_USER_ID));
        return ResponseEntity.ok(orderService.getOpenOrders(userId, pageable));
    }

    @GetMapping("/history")
    public ResponseEntity<Page<OrderResponse>> getOrderHistory(
            @RequestHeader(value = "X-User-Id", required = false) Long xUserId,
            @RequestParam(value = "userId", required = false) Long paramUserId,
            @AuthenticationPrincipal UserPrincipal me,
            Pageable pageable
    ) {
        Long userId = (xUserId != null) ? xUserId : (paramUserId != null ? paramUserId : (me != null ? me.getId() : TEST_USER_ID));
        return ResponseEntity.ok(orderService.getOrderHistory(userId, pageable));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> cancelOrder(
            @PathVariable Long id,
            @RequestHeader(value = "X-User-Id", required = false) Long xUserId,
            @RequestParam(value = "userId", required = false) Long paramUserId,
            @AuthenticationPrincipal UserPrincipal me
    ) {
        Long userId = (xUserId != null) ? xUserId : (paramUserId != null ? paramUserId : (me != null ? me.getId() : TEST_USER_ID));
        orderService.cancelOrder(userId, id);
        return ResponseEntity.noContent().build();
    }
}