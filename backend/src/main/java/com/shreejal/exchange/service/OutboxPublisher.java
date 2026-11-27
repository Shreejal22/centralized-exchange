package com.shreejal.exchange.service;

import com.shreejal.exchange.config.RabbitTopologyConfig;
import com.shreejal.exchange.model.OutboxEvent;
import com.shreejal.exchange.repository.OutboxEventRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.core.MessageDeliveryMode;
import org.springframework.amqp.rabbit.connection.CorrelationData;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.data.domain.PageRequest;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.concurrent.TimeUnit;

@Slf4j
@Service
@RequiredArgsConstructor
public class OutboxPublisher {

    private final OutboxEventRepository outboxEventRepository;
    private final RabbitTemplate rabbitTemplate;

    @Scheduled(fixedDelay = 1000)
    public void publishOutboxEvents() {
        // Fetch a batch of unpublished events, oldest first
        List<OutboxEvent> events = outboxEventRepository.findUnpublished(PageRequest.of(0, 100));

        if (events.isEmpty()) {
            return;
        }

        log.info("Found {} unpublished outbox events. Publishing to RabbitMQ...", events.size());

        for (OutboxEvent event : events) {
            try {
                // 1. Build routing key: e.g., "order.order_updated" or "trade.trade_executed"
                String routingKey = event.getAggregateType().toLowerCase() + "." + event.getEventType().toLowerCase();
                CorrelationData correlationData = new CorrelationData(String.valueOf(event.getId()));

                // 2. Publish to RabbitMQ
                rabbitTemplate.convertAndSend(
                        RabbitTopologyConfig.EXCHANGE,
                        routingKey,
                        event.getPayload(),
                        message -> {
                            message.getMessageProperties().setContentType("application/json");
                            message.getMessageProperties().setDeliveryMode(MessageDeliveryMode.PERSISTENT);
                            message.getMessageProperties().setHeader("eventType", event.getEventType());
                            message.getMessageProperties().setHeader("aggregateType", event.getAggregateType());
                            message.getMessageProperties().setHeader("aggregateId", event.getAggregateId());
                            message.getMessageProperties().setHeader("messageId", event.getId());
                            return message;
                        },
                        correlationData
                );

                // 3. Wait for Broker ACK (with 5 second timeout)
                CorrelationData.Confirm confirm = correlationData.getFuture().get(5, TimeUnit.SECONDS);
                if (!confirm.isAck()) {
                    throw new RuntimeException("Broker rejected message: " + confirm.getReason());
                }

                // 4. Mark as processed ONLY after ACK
                event.setProcessedAt(Instant.now());
                outboxEventRepository.save(event);

            } catch (Exception e) {
                log.warn("RabbitMQ unavailable for outbox event ID {}: {}. Will retry.", event.getId(), e.getMessage());

                // Increment retry count and save
                event.setRetryCount(event.getRetryCount() + 1);
                outboxEventRepository.save(event);

                // Break the loop to maintain ordering. The next run will retry.
                break;
            }
        }
    }
}