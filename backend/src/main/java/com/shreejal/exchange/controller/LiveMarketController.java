package com.shreejal.exchange.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@RestController
@RequestMapping("/api/live")
@CrossOrigin(origins = "*")
public class LiveMarketController {

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(3))
            .build();

    private final Map<String, CachedResponse> cache = new ConcurrentHashMap<>();

    private record CachedResponse(String body, long timestamp) {}

    @GetMapping("/markets")
    public ResponseEntity<String> getLiveMarkets() {
        CachedResponse cached = cache.get("markets");
        long now = System.currentTimeMillis();
        if (cached != null && now - cached.timestamp() < 10000) {
            return ResponseEntity.ok().header("Content-Type", "application/json").body(cached.body());
        }

        try {
            String symbols = "[\"BTCUSDT\",\"ETHUSDT\",\"SOLUSDT\",\"BNBUSDT\",\"XRPUSDT\",\"DOGEUSDT\",\"ADAUSDT\",\"AVAXUSDT\",\"LINKUSDT\",\"SUIUSDT\",\"NEARUSDT\",\"DOTUSDT\",\"POLUSDT\",\"ARBUSDT\",\"OPUSDT\",\"PEPEUSDT\",\"SHIBUSDT\",\"LTCUSDT\",\"ATOMUSDT\",\"APTUSDT\"]";
            String url = "https://api.binance.com/api/v3/ticker/24hr?symbols=" + java.net.URLEncoder.encode(symbols, java.nio.charset.StandardCharsets.UTF_8);

            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .timeout(Duration.ofSeconds(4))
                    .GET()
                    .build();

            HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
            if (resp.statusCode() == 200) {
                cache.put("markets", new CachedResponse(resp.body(), now));
                return ResponseEntity.ok().header("Content-Type", "application/json").body(resp.body());
            }
        } catch (Exception ignored) {}

        if (cached != null) {
            return ResponseEntity.ok().header("Content-Type", "application/json").body(cached.body());
        }
        return ResponseEntity.ok().header("Content-Type", "application/json").body("[]");
    }

    @GetMapping("/klines")
    public ResponseEntity<String> getLiveKlines(
            @RequestParam(defaultValue = "BTCUSDT") String symbol,
            @RequestParam(defaultValue = "1h") String interval,
            @RequestParam(defaultValue = "100") int limit) {

        String cleanSym = symbol.replace("_", "").replace("-", "").toUpperCase();
        String cacheKey = cleanSym + "_" + interval + "_" + limit;
        CachedResponse cached = cache.get(cacheKey);
        long now = System.currentTimeMillis();

        if (cached != null && now - cached.timestamp() < 15000) {
            return ResponseEntity.ok().header("Content-Type", "application/json").body(cached.body());
        }

        try {
            String url = "https://api.binance.com/api/v3/klines?symbol=" + cleanSym + "&interval=" + interval + "&limit=" + limit;
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .timeout(Duration.ofSeconds(4))
                    .GET()
                    .build();

            HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
            if (resp.statusCode() == 200) {
                cache.put(cacheKey, new CachedResponse(resp.body(), now));
                return ResponseEntity.ok().header("Content-Type", "application/json").body(resp.body());
            }
        } catch (Exception ignored) {}

        if (cached != null) {
            return ResponseEntity.ok().header("Content-Type", "application/json").body(cached.body());
        }
        return ResponseEntity.ok().header("Content-Type", "application/json").body("[]");
    }

    @GetMapping("/stats")
    public ResponseEntity<String> getLiveStats() {
        CachedResponse cached = cache.get("stats");
        long now = System.currentTimeMillis();

        if (cached != null && now - cached.timestamp() < 30000) {
            return ResponseEntity.ok().header("Content-Type", "application/json").body(cached.body());
        }

        try {
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create("https://api.coingecko.com/api/v3/global"))
                    .timeout(Duration.ofSeconds(4))
                    .GET()
                    .build();

            HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
            if (resp.statusCode() == 200) {
                cache.put("stats", new CachedResponse(resp.body(), now));
                return ResponseEntity.ok().header("Content-Type", "application/json").body(resp.body());
            }
        } catch (Exception ignored) {}

        if (cached != null) {
            return ResponseEntity.ok().header("Content-Type", "application/json").body(cached.body());
        }

        String fallback = "{\"globalVolume24h\":\"$64.91B\",\"assetsListed\":\"350+\",\"executionSpeed\":\"< 10ms\",\"supportedCountries\":\"180+\"}";
        return ResponseEntity.ok().header("Content-Type", "application/json").body(fallback);
    }
}
