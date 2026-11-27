package com.shreejal.exchange.controller;

import com.shreejal.exchange.dto.CandleResponse;
import com.shreejal.exchange.dto.OrderBookResponse;
import com.shreejal.exchange.dto.TickerResponse;
import com.shreejal.exchange.dto.TradeResponse;
import com.shreejal.exchange.service.MarketService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/markets")
public class MarketController {

    private final MarketService marketService;

    public MarketController(MarketService marketService) {
        this.marketService = marketService;
    }

    @GetMapping("/{symbol}/orderbook")
    public ResponseEntity<OrderBookResponse> getOrderBook(
            @PathVariable String symbol,
            @RequestParam(defaultValue = "20") int limit
    ) {

        return ResponseEntity.ok(marketService.getOrderBook(symbol, limit));
    }
    @GetMapping("/{symbol}/trades")
    public ResponseEntity<Page<TradeResponse>> getRecentTrades(
            @PathVariable String symbol,
            Pageable pageable
    ) {
        return ResponseEntity.ok(marketService.getRecentTrades(symbol, pageable));
    }
    @GetMapping("/{symbol}/ticker")
    public ResponseEntity<TickerResponse> getTicker(@PathVariable String symbol) {
        return ResponseEntity.ok(marketService.getTicker(symbol));
    }
    @GetMapping("/{symbol}/candles")
    public ResponseEntity<List<CandleResponse>> getCandles(
            @PathVariable String symbol,
            @RequestParam(defaultValue = "1m") String interval,
            @RequestParam(defaultValue = "100") int limit
    ) {
        return ResponseEntity.ok(marketService.getCandles(symbol, interval, limit));
    }
}