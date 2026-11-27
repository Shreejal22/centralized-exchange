package com.shreejal.exchange.repository;

import com.shreejal.exchange.model.OutboxEvent;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface OutboxEventRepository
        extends JpaRepository<OutboxEvent, Long> {

    @Query("""
            SELECT e FROM OutboxEvent e
            WHERE e.processedAt IS NULL
            ORDER BY e.id ASC
            """)
    List<OutboxEvent> findUnpublished(Pageable pageable);
}