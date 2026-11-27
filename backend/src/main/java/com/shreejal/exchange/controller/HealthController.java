package com.shreejal.exchange.controller;

import org.springframework.data.redis.connection.RedisConnection;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import javax.sql.DataSource;
import java.sql.Connection;
import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/actuator")
public class HealthController {

    private final DataSource dataSource;
    private final RedisConnectionFactory redisConnectionFactory;

    public HealthController(DataSource dataSource, RedisConnectionFactory redisConnectionFactory) {
        this.dataSource = dataSource;
        this.redisConnectionFactory = redisConnectionFactory;
    }

    @GetMapping("/health")
    public ResponseEntity<Map<String, Object>> health() {
        Map<String, Object> details = new HashMap<>();
        boolean isHealthy = true;

        // 1. PostgreSQL DB Check
        try (Connection conn = dataSource.getConnection()) {
            boolean valid = conn.isValid(2);
            details.put("db", Map.of("status", valid ? "UP" : "DOWN", "database", "PostgreSQL"));
            if (!valid) isHealthy = false;
        } catch (Exception e) {
            details.put("db", Map.of("status", "DOWN", "error", e.getMessage()));
            isHealthy = false;
        }

        // 2. Redis Check
        try (RedisConnection conn = redisConnectionFactory.getConnection()) {
            String ping = conn.ping();
            details.put("redis", Map.of("status", "PONG".equalsIgnoreCase(ping) ? "UP" : "DOWN"));
        } catch (Exception e) {
            details.put("redis", Map.of("status", "DOWN", "error", e.getMessage()));
        }

        Map<String, Object> response = new HashMap<>();
        response.put("status", isHealthy ? "UP" : "DOWN");
        response.put("components", details);
        response.put("groups", new String[]{"liveness", "readiness"});

        return ResponseEntity.ok(response);
    }
}