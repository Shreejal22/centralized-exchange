package com.shreejal.exchange.metrics;

import io.micrometer.core.instrument.Counter;
import io.micrometer.core.instrument.MeterRegistry;
import io.micrometer.core.instrument.Timer;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentMap;
import java.util.concurrent.TimeUnit;

@Component
public class ExchangeMetrics {

    private final MeterRegistry registry;
    private final ConcurrentMap<String, Timer> latencyTimers = new ConcurrentHashMap<>();
    private final ConcurrentMap<String, Counter> orderCounters = new ConcurrentHashMap<>();
    private final ConcurrentMap<String, Counter> tradeCounters = new ConcurrentHashMap<>();

    public ExchangeMetrics(MeterRegistry registry) {
        this.registry = registry;
    }

    /**
     * Records the microsecond/nanosecond duration of an in-memory order match.
     */
    public void recordMatchLatency(String symbol, String side, long durationNanos) {
        String key = symbol + ":" + side;
        Timer timer = latencyTimers.computeIfAbsent(key, k ->
                Timer.builder("order.match.latency")
                        .description("In-memory matching engine latency percentiles")
                        .tag("symbol", symbol)
                        .tag("side", side)
                        .publishPercentiles(0.5, 0.95, 0.99)
                        .publishPercentileHistogram()
                        .minimumExpectedValue(Duration.ofNanos(1_000))
                        .maximumExpectedValue(Duration.ofMillis(50))
                        .register(registry)
        );
        timer.record(durationNanos, TimeUnit.NANOSECONDS);
    }

    /**
     * Increments the total orders placed counter.
     */
    public void recordOrderPlaced(String symbol, String side, String orderType) {
        String key = symbol + ":" + side + ":" + orderType;
        Counter counter = orderCounters.computeIfAbsent(key, k ->
                Counter.builder("orders.placed.total")
                        .description("Total number of orders placed")
                        .tag("symbol", symbol)
                        .tag("side", side)
                        .tag("type", orderType)
                        .register(registry)
        );
        counter.increment();
    }

    /**
     * Increments the total trades matched counter and traded volume.
     */
    public void recordTradeMatched(String symbol, double quantity) {
        Counter counter = tradeCounters.computeIfAbsent(symbol, k ->
                Counter.builder("trades.matched.total")
                        .description("Total number of trades executed")
                        .tag("symbol", symbol)
                        .register(registry)
        );
        counter.increment();
    }
}
