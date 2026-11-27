package com.shreejal.exchange.repository;

import com.shreejal.exchange.model.Candle;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CandleRepository extends JpaRepository<Candle, Long> {

    Page<Candle> findByTradingPair_SymbolAndIntervalOrderByOpenTimeDesc(
            String symbol,
            String interval,
            Pageable pageable
    );

    java.util.Optional<Candle> findByTradingPairAndIntervalAndOpenTime(
            com.shreejal.exchange.model.TradingPair tradingPair,
            String interval,
            java.time.Instant openTime
    );
}