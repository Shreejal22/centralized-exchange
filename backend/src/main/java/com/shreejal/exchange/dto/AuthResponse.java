package com.shreejal.exchange.dto;

public record AuthResponse(
        String tokenType,
        String accessToken,
        long expiresIn
) {
}