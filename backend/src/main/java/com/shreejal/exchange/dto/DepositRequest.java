package com.shreejal.exchange.dto;

import java.math.BigDecimal;

public record DepositRequest(
        String symbol,
        BigDecimal amount,
        String idempotencyKey
) {
}
