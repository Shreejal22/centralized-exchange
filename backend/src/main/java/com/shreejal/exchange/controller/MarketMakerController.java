package com.shreejal.exchange.controller;

import com.shreejal.exchange.service.MarketMakerService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/market-maker")
public class MarketMakerController {

    private final MarketMakerService marketMakerService;

    public MarketMakerController(MarketMakerService marketMakerService) {
        this.marketMakerService = marketMakerService;
    }

    @GetMapping("/status")
    public ResponseEntity<Map<String, Object>> getStatus() {
        return ResponseEntity.ok(marketMakerService.getStatus());
    }

    @PostMapping("/start")
    public ResponseEntity<Map<String, Object>> start() {
        marketMakerService.start();
        return ResponseEntity.ok(marketMakerService.getStatus());
    }

    @PostMapping("/stop")
    public ResponseEntity<Map<String, Object>> stop() {
        marketMakerService.stop();
        return ResponseEntity.ok(marketMakerService.getStatus());
    }

    @PostMapping("/step")
    public ResponseEntity<Map<String, Object>> step() {
        return ResponseEntity.ok(marketMakerService.step());
    }
}
