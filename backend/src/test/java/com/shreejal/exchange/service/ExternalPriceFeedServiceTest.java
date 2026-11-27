package com.shreejal.exchange.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.*;

class ExternalPriceFeedServiceTest {

    private ExternalPriceFeedService priceFeedService;

    @BeforeEach
    void setUp() {
        priceFeedService = new ExternalPriceFeedService(new ObjectMapper());
    }

    @Test
    @DisplayName("getMidPrice returns valid positive price for BTC_USDT")
    void getMidPrice_ReturnsPositivePrice() {
        BigDecimal price = priceFeedService.getMidPrice("BTC_USDT");

        assertNotNull(price);
        assertTrue(price.compareTo(BigDecimal.ZERO) > 0);
        // Reasonable crypto price boundary
        assertTrue(price.compareTo(new BigDecimal("1000.00")) > 0);
    }

    @Test
    @DisplayName("getMidPrice caches price within short TTL window")
    void getMidPrice_CachesWithinTtl() {
        BigDecimal price1 = priceFeedService.getMidPrice("BTC_USDT");
        BigDecimal price2 = priceFeedService.getMidPrice("BTC_USDT");

        assertEquals(price1, price2, "Immediate subsequent calls should return identical cached price");
    }

    @Test
    @DisplayName("getPriceSource returns either EXTERNAL or SIMULATED")
    void getPriceSource_ValidSource() {
        priceFeedService.getMidPrice("BTC_USDT");
        String source = priceFeedService.getPriceSource("BTC_USDT");

        assertNotNull(source);
        assertTrue(source.equals("EXTERNAL") || source.equals("SIMULATED"));
    }
}
