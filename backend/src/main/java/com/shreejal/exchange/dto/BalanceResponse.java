package com.shreejal.exchange.dto;

import java.math.BigDecimal;

public record BalanceResponse(
        String asset,
        BigDecimal available,
        BigDecimal locked,
        BigDecimal total
) {}