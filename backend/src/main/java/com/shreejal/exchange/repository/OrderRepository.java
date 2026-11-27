package com.shreejal.exchange.repository;

import com.shreejal.exchange.model.Order;
import com.shreejal.exchange.model.TradingPair;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface OrderRepository extends JpaRepository<Order, Long> {

    Optional<Order> findByUser_IdAndClientOrderId(
            Long userId,
            String clientOrderId
    );

    List<Order> findByTradingPairAndStatusInOrderByIdAsc(
            TradingPair tradingPair,
            List<String> statuses
    );

    Optional<Order> findByMatchingId(UUID matchingId);

    @Query(value = """
        SELECT o FROM Order o
        JOIN FETCH o.tradingPair tp
        WHERE o.user.id = :userId AND o.status IN :statuses
    """, countQuery = "SELECT count(o) FROM Order o WHERE o.user.id = :userId AND o.status IN :statuses")
    Page<Order> findByUser_IdAndStatusIn(
            @Param("userId") Long userId,
            @Param("statuses") List<String> statuses,
            Pageable pageable
    );

    @Query("""
        SELECT o FROM Order o
        JOIN FETCH o.tradingPair tp
        JOIN FETCH tp.baseAsset
        JOIN FETCH tp.quoteAsset
        JOIN FETCH o.user
        WHERE o.id = :id
    """)
    Optional<Order> findByIdWithDetails(@Param("id") Long id);

    @Query("""
        SELECT o FROM Order o
        JOIN FETCH o.tradingPair tp
        JOIN FETCH tp.baseAsset
        JOIN FETCH tp.quoteAsset
        JOIN FETCH o.user
        WHERE o.user.id = :userId
          AND tp.symbol = :symbol
          AND o.status IN :statuses
    """)
    List<Order> findByUser_IdAndTradingPair_SymbolAndStatusIn(
            @Param("userId") Long userId,
            @Param("symbol") String symbol,
            @Param("statuses") List<String> statuses
    );

    @Query("""
        SELECT o FROM Order o
        WHERE o.tradingPair.symbol = :symbol
          AND o.side = 'SELL'
          AND o.status IN ('NEW', 'PARTIALLY_FILLED')
          AND o.price <= :price
          AND o.user.id <> :userId
        ORDER BY o.price ASC, o.id ASC
    """)
    List<Order> findCrossingAsks(
            @Param("symbol") String symbol,
            @Param("price") BigDecimal price,
            @Param("userId") Long userId
    );

    @Query("""
        SELECT o FROM Order o
        WHERE o.tradingPair.symbol = :symbol
          AND o.side = 'BUY'
          AND o.status IN ('NEW', 'PARTIALLY_FILLED')
          AND o.price >= :price
          AND o.user.id <> :userId
        ORDER BY o.price DESC, o.id ASC
    """)
    List<Order> findCrossingBids(
            @Param("symbol") String symbol,
            @Param("price") BigDecimal price,
            @Param("userId") Long userId
    );
}
