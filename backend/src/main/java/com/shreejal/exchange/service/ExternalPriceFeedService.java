package com.shreejal.exchange.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.Instant;
import java.util.Random;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentMap;

@Slf4j
@Service
public class ExternalPriceFeedService {

    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;
    private final Random random = new Random();

    // In-memory cache of current mid prices per symbol
    private final ConcurrentMap<String, CachedPrice> priceCache = new ConcurrentHashMap<>();

    private record CachedPrice(BigDecimal price, Instant timestamp, String source) {}

    public ExternalPriceFeedService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(2))
                .build();
    }

    /**
     * Gets the latest mid-market price for a symbol (e.g. "BTC_USDT").
     * Attempts Binance -> Coinbase -> Stochastic Simulation (GBM/Ornstein-Uhlenbeck).
     */
    public BigDecimal getMidPrice(String symbol) {
        String normalized = symbol.replace("-", "_").toUpperCase();
        CachedPrice cached = priceCache.get(normalized);

        // Refresh cache if older than 3 seconds
        if (cached == null || Duration.between(cached.timestamp(), Instant.now()).getSeconds() > 3) {
            BigDecimal freshPrice = fetchExternalOrSimulate(normalized);
            String source = (freshPrice != null) ? "EXTERNAL" : "SIMULATED";
            if (freshPrice == null) {
                freshPrice = simulateStep(normalized, cached != null ? cached.price() : baselineForSymbol(normalized));
            }
            cached = new CachedPrice(freshPrice, Instant.now(), source);
            priceCache.put(normalized, cached);
        }

        return cached.price();
    }

    public String getPriceSource(String symbol) {
        String normalized = symbol.replace("-", "_").toUpperCase();
        CachedPrice cached = priceCache.get(normalized);
        return cached != null ? cached.source() : "SIMULATED";
    }

    private BigDecimal fetchExternalOrSimulate(String symbol) {
        BigDecimal binancePrice = fetchBinance(symbol);
        if (binancePrice != null) {
            return binancePrice;
        }

        BigDecimal coinbasePrice = fetchCoinbase(symbol);
        if (coinbasePrice != null) {
            return coinbasePrice;
        }

        return null; // fallback to stochastic simulation
    }

    private BigDecimal fetchBinance(String symbol) {
        try {
            String binanceSymbol = symbol.replace("_", "").toUpperCase();
            String url = "https://api.binance.com/api/v3/ticker/price?symbol=" + binanceSymbol;

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .timeout(Duration.ofSeconds(2))
                    .header("User-Agent", "Mozilla/5.0")
                    .GET()
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() == 200) {
                JsonNode node = objectMapper.readTree(response.body());
                if (node.has("price")) {
                    BigDecimal price = new BigDecimal(node.get("price").asText()).setScale(2, RoundingMode.HALF_UP);
                    log.debug("Fetched Binance price for {}: {}", symbol, price);
                    return price;
                }
            }
        } catch (Exception e) {
            log.trace("Binance public feed unreachable: {}", e.getMessage());
        }
        return null;
    }

    private BigDecimal fetchCoinbase(String symbol) {
        try {
            String base = symbol.split("_")[0];
            String url = "https://api.coinbase.com/v2/prices/" + base + "-USD/spot";

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .timeout(Duration.ofSeconds(2))
                    .header("User-Agent", "Mozilla/5.0")
                    .GET()
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() == 200) {
                JsonNode node = objectMapper.readTree(response.body());
                if (node.has("data") && node.get("data").has("amount")) {
                    BigDecimal price = new BigDecimal(node.get("data").get("amount").asText()).setScale(2, RoundingMode.HALF_UP);
                    log.debug("Fetched Coinbase price for {}: {}", symbol, price);
                    return price;
                }
            }
        } catch (Exception e) {
            log.trace("Coinbase public feed unreachable: {}", e.getMessage());
        }
        return null;
    }

    /**
     * Mean-reverting Ornstein-Uhlenbeck stochastic price process.
     * dS = theta * (mu - S) * dt + sigma * S * dW
     */
    private BigDecimal simulateStep(String symbol, BigDecimal currentPrice) {
        BigDecimal mu = baselineForSymbol(symbol);
        double theta = 0.08;
        double sigma = 0.0015;
        double z = random.nextGaussian();

        double s = currentPrice.doubleValue();
        double drift = theta * (mu.doubleValue() - s);
        double shock = sigma * s * z;
        double nextS = Math.max(100.0, s + drift + shock);

        BigDecimal step = BigDecimal.valueOf(nextS).setScale(2, RoundingMode.HALF_UP);
        log.trace("Simulated stochastic price step for {}: {}", symbol, step);
        return step;
    }

    private BigDecimal baselineForSymbol(String symbol) {
        if (symbol.contains("BTC")) return new BigDecimal("65000.00");
        if (symbol.contains("ETH")) return new BigDecimal("3500.00");
        if (symbol.contains("SOL")) return new BigDecimal("180.00");
        return new BigDecimal("100.00");
    }
}
