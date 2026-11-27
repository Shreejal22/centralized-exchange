package com.shreejal.exchange.metrics;

import io.micrometer.core.instrument.MeterRegistry;
import io.micrometer.core.instrument.simple.SimpleMeterRegistry;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class ExchangeMetricsTest {

    private MeterRegistry registry;
    private ExchangeMetrics exchangeMetrics;

    @BeforeEach
    void setUp() {
        registry = new SimpleMeterRegistry();
        exchangeMetrics = new ExchangeMetrics(registry);
    }

    @Test
    @DisplayName("recordMatchLatency registers and updates timer with percentiles")
    void recordMatchLatency_Success() {
        exchangeMetrics.recordMatchLatency("BTC_USDT", "BUY", 1_500_000L); // 1.5ms
        exchangeMetrics.recordMatchLatency("BTC_USDT", "BUY", 2_000_000L); // 2.0ms

        var timer = registry.find("order.match.latency")
                .tag("symbol", "BTC_USDT")
                .tag("side", "BUY")
                .timer();

        assertNotNull(timer);
        assertEquals(2, timer.count());
        assertTrue(timer.totalTime(java.util.concurrent.TimeUnit.MILLISECONDS) >= 3.0);
    }

    @Test
    @DisplayName("recordOrderPlaced increments orders placed counter")
    void recordOrderPlaced_Success() {
        exchangeMetrics.recordOrderPlaced("BTC_USDT", "BUY", "LIMIT");
        exchangeMetrics.recordOrderPlaced("BTC_USDT", "BUY", "LIMIT");

        var counter = registry.find("orders.placed.total")
                .tag("symbol", "BTC_USDT")
                .tag("side", "BUY")
                .tag("type", "LIMIT")
                .counter();

        assertNotNull(counter);
        assertEquals(2.0, counter.count());
    }

    @Test
    @DisplayName("recordTradeMatched increments trades matched counter")
    void recordTradeMatched_Success() {
        exchangeMetrics.recordTradeMatched("BTC_USDT", 0.5);
        exchangeMetrics.recordTradeMatched("BTC_USDT", 1.2);

        var counter = registry.find("trades.matched.total")
                .tag("symbol", "BTC_USDT")
                .counter();

        assertNotNull(counter);
        assertEquals(2.0, counter.count());
    }
}
