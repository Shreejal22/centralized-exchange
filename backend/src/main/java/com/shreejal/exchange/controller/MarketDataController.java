package com.shreejal.exchange.controller;

import com.shreejal.exchange.dto.OrderBookSnapshot;
import com.shreejal.exchange.service.OrderBookService;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/market")
public class MarketDataController {

    private final OrderBookService orderBookService;

    public MarketDataController(OrderBookService orderBookService) {
        this.orderBookService = orderBookService;
    }

    @GetMapping(value = {"/{symbol}/orderbook", "/{symbol}/orderBook"})
    public OrderBookSnapshot getOrderBook(
            @PathVariable String symbol,
            @RequestParam(defaultValue = "50") int depth) {
        return orderBookService.snapshot(symbol, Math.min(depth, 200));
    }
}