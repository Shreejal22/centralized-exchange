package com.shreejal.exchange.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentMap;
import java.util.concurrent.atomic.AtomicLong;

@Slf4j
@Service
@RequiredArgsConstructor
public class SequenceService {

    private final StringRedisTemplate redisTemplate;
    private final ConcurrentMap<String, AtomicLong> inMemoryFallbacks = new ConcurrentHashMap<>();

    /**
     * Atomically increments and returns a sequence number for a specific key.
     * e.g., key = "market:BTC-USDT" -> returns 1, 2, 3...
     * Gracefully falls back to an in-memory sequence if Redis is unavailable.
     */
    public long nextSequence(String key) {
        try {
            Long seq = redisTemplate.opsForValue().increment("seq:" + key);
            if (seq != null) {
                return seq;
            }
        } catch (Exception e) {
            log.warn("Redis unavailable for sequence key '{}', using in-memory sequence fallback: {}", key, e.getMessage());
        }
        return inMemoryFallbacks.computeIfAbsent(key, k -> new AtomicLong(System.currentTimeMillis())).incrementAndGet();
    }
}