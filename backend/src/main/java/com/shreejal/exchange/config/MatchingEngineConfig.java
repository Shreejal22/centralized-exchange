package com.shreejal.exchange.config;

import com.shreejal.exchange.matching.MatchingEngine;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class MatchingEngineConfig {

    @Bean
    public MatchingEngine matchingEngine(com.shreejal.exchange.matching.MatchingEngineRegistry registry) {
        return registry.getOrCreate("BTC_USDT");
    }
}