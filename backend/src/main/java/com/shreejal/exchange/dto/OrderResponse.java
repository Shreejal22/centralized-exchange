package com.shreejal.exchange.dto;

import com.shreejal.exchange.model.Order;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record OrderResponse(
        Long id,
        UUID matchingId,
        String symbol,
        String side,
        String orderType,
        String timeInForce,
        BigDecimal price,
        BigDecimal quantity,
        BigDecimal filledQuantity,
        String status,
        String clientOrderId,
        Instant createdAt,
        Instant updatedAt
) {

    public static OrderResponse from(Order order) {
        return new OrderResponse(
                order.getId(),
                order.getMatchingId(),
                order.getTradingPair().getSymbol(),
                order.getSide(),
                order.getOrderType(),
                order.getTimeInForce(),
                order.getPrice(),
                order.getQuantity(),
                order.getFilledQuantity(),
                order.getStatus(),
                order.getClientOrderId(),
                order.getCreatedAt(),
                order.getUpdatedAt()
        );
    }
}