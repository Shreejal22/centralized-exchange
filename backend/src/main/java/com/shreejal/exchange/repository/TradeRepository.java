package com.shreejal.exchange.repository;

import com.shreejal.exchange.model.Trade;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Optional;

public interface TradeRepository extends JpaRepository<Trade, Long> {

    @EntityGraph(attributePaths = {"takerOrder"})
    Page<Trade> findByTradingPair_SymbolOrderByExecutedAtDesc(
            String symbol,
            Pageable pageable
    );


    Optional<Trade> findFirstByTradingPair_SymbolOrderByExecutedAtDesc(String symbol);

    Optional<Trade> findFirstByTradingPair_SymbolAndExecutedAtGreaterThanEqualOrderByExecutedAtAsc(
            String symbol,
            Instant since
    );


    @Query("""
        SELECT 
            MAX(t.price) as highPrice,
            MIN(t.price) as lowPrice,
            SUM(t.quantity) as volume,
            SUM(t.quoteQuantity) as quoteVolume
        FROM Trade t
        WHERE t.tradingPair.symbol = :symbol
        AND t.executedAt >= :since
    """)
    TickerStats get24hStats(@Param("symbol") String symbol, @Param("since") Instant since);

    interface TickerStats {
        BigDecimal getHighPrice();
        BigDecimal getLowPrice();
        BigDecimal getVolume();
        BigDecimal getQuoteVolume();
    }
}