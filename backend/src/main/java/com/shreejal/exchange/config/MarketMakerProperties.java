package com.shreejal.exchange.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

import java.math.BigDecimal;

@Getter
@Setter
@Configuration
@ConfigurationProperties(prefix = "exchange.market-maker")
public class MarketMakerProperties {

    /**
     * Whether the internal market maker daemon is enabled on startup.
     */
    private boolean enabled = true;

    /**
     * Target trading pair symbol (e.g. BTC_USDT).
     */
    private String symbol = "BTC_USDT";

    /**
     * Quoting tick interval in milliseconds.
     */
    private long intervalMs = 2500;

    /**
     * User ID used for placing maker quotes (liquidity provision).
     */
    private Long makerUserId = 1L;

    /**
     * User ID used for placing taker orders (market crossing volume).
     */
    private Long takerUserId = 2L;

    /**
     * Number of book depth tiers quoted on bid and ask sides.
     */
    private int depth = 8;

    /**
     * Base spread percentage from mid price (0.0005 = 0.05%).
     */
    private BigDecimal spreadPct = new BigDecimal("0.0005");

    /**
     * Whether to simulate taker trades to generate volume and animate chart.
     */
    private boolean takerEnabled = true;

    /**
     * Frequency of taker trades (e.g., every 2 quoting cycles).
     */
    private int takerIntervalTicks = 2;
}
