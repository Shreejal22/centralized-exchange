package com.shreejal.exchange.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.shreejal.exchange.config.RabbitTopologyConfig;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.core.Message;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;

@Slf4j
@Service
@RequiredArgsConstructor
public class WebSocketBridge {

    private final SimpMessagingTemplate messagingTemplate;
    private final ObjectMapper objectMapper;
    private final MarketService marketService;
    private final OrderBookService orderBookService;
    private final java.util.concurrent.ConcurrentHashMap<String, Long> lastOrderBookPush = new java.util.concurrent.ConcurrentHashMap<>();

    @RabbitListener(queues = RabbitTopologyConfig.WS_QUEUE)
    public void handleMessage(Message message) {
        try {
            String payload = new String(message.getBody(), StandardCharsets.UTF_8);
            String eventType = (String) message.getMessageProperties().getHeaders().get("eventType");

            log.debug("Bridge received event: {}", eventType);

            JsonNode jsonNode = objectMapper.readTree(payload);
            String symbol = jsonNode.has("symbol") ? jsonNode.get("symbol").asText() : null;

            Long userId = jsonNode.has("userId") ? jsonNode.get("userId").asLong() : null;

            if ("TRADE_EXECUTED".equals(eventType)) {
                if (symbol != null) {
                    messagingTemplate.convertAndSend("/topic/market." + symbol + ".trades", payload);
                    messagingTemplate.convertAndSend("/topic/market." + symbol.replace("_", "-") + ".trades", payload);
                    try {
                        com.shreejal.exchange.dto.TickerResponse ticker = marketService.getTicker(symbol);
                        messagingTemplate.convertAndSend("/topic/market." + symbol + ".ticker", ticker);
                        messagingTemplate.convertAndSend("/topic/market." + symbol.replace("_", "-") + ".ticker", ticker);
                    } catch (Exception e) {
                        log.warn("Failed to generate ticker for {}: {}", symbol, e.getMessage());
                    }
                    log.info("⚡ Pushed trade & ticker to /topic/market.{}.trades / ticker", symbol);
                }
            }
            else if ("ORDER_UPDATED".equals(eventType) || "ORDER_CANCELED".equals(eventType)) {
                if (userId != null) {
                    messagingTemplate.convertAndSend("/topic/user." + userId + ".orders", payload);
                    messagingTemplate.convertAndSend("/topic/user.orders", payload);
                    log.debug("Pushed to /topic/user.{}.orders", userId);
                }
                if (symbol != null) {
                    long now = System.currentTimeMillis();
                    Long lastTime = lastOrderBookPush.get(symbol);
                    if (lastTime == null || (now - lastTime) >= 200) {
                        lastOrderBookPush.put(symbol, now);
                        try {
                            var snap = orderBookService.snapshot(symbol, 50);
                            messagingTemplate.convertAndSend("/topic/market." + symbol + ".orderbook", snap);
                            messagingTemplate.convertAndSend("/topic/market." + symbol.replace("_", "-") + ".orderbook", snap);
                            messagingTemplate.convertAndSend("/topic/market." + symbol.replace("_", "-") + ".orderBook", snap);
                            log.debug("Pushed valid OrderBookSnapshot to /topic/market.{}.orderbook", symbol);
                        } catch (Exception e) {
                            log.debug("Failed to push immediate orderbook snapshot: {}", e.getMessage());
                        }
                    }
                }
            }
            else if ("BALANCE_UPDATED".equals(eventType)) {
                messagingTemplate.convertAndSend("/topic/user.balances", payload);
                if (userId != null) {
                    messagingTemplate.convertAndSend("/topic/user." + userId + ".balances", payload);
                }
            }
        } catch (Exception e) {
            log.error("Failed to process WebSocket bridge message", e);
        }
    }
}