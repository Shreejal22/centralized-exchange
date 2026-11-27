package com.shreejal.exchange.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.time.Duration;

@Slf4j
@Service
@RequiredArgsConstructor
public class RateLimitService {

    private final StringRedisTemplate redisTemplate;

    /**
     * Checks if a request is allowed under the rate limit.
     * @param key unique identifier (e.g., "order:userId:1", "auth:ip:127.0.0.1")
     * @param maxRequests maximum allowed requests in the time window
     * @param windowSeconds time window in seconds
     * @return true if allowed, false if limit exceeded
     */
    public boolean allowRequest(String key, int maxRequests, int windowSeconds) {
        try {
            String redisKey = "ratelimit:" + key;
            Long count = redisTemplate.opsForValue().increment(redisKey);
            if (count != null && count == 1) {
                redisTemplate.expire(redisKey, Duration.ofSeconds(windowSeconds));
            }
            return count == null || count <= maxRequests;
        } catch (Exception e) {
            log.warn("Redis rate limiter unavailable for key '{}', allowing request: {}", key, e.getMessage());
            return true; // fail-open for resilience
        }
    }
}
