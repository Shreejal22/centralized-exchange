package com.shreejal.exchange.config;

import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.core.*;
import org.springframework.amqp.rabbit.connection.ConnectionFactory;
import org.springframework.amqp.rabbit.core.RabbitAdmin;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Slf4j
@Configuration
public class RabbitTopologyConfig {


    public static final String EXCHANGE    = "exchange.events";
    public static final String AUDIT_QUEUE = "exchange.events.audit";
    public static final String WS_QUEUE    = "exchange.events.ws";
    @Bean
    public Declarables exchangeTopology() {
        TopicExchange exchange = ExchangeBuilder
                .topicExchange(EXCHANGE)
                .durable(true)
                .build();

        // 1. Audit Queue (catches everything)
        Queue audit = QueueBuilder.durable(AUDIT_QUEUE).build();
        Binding auditBinding = BindingBuilder.bind(audit).to(exchange).with("#");

        // 2. WebSocket Queue (catches everything for the bridge)
        Queue wsQueue = QueueBuilder.durable(WS_QUEUE).build();
        Binding wsBinding = BindingBuilder.bind(wsQueue).to(exchange).with("#");

        return new Declarables(exchange, audit, auditBinding, wsQueue, wsBinding);
    }


    @Bean
    public RabbitAdmin rabbitAdmin(ConnectionFactory connectionFactory) {
        RabbitAdmin admin = new RabbitAdmin(connectionFactory);
        admin.setAutoStartup(true);
        admin.setIgnoreDeclarationExceptions(false);
        return admin;
    }

    @Bean
    public RabbitTemplate rabbitTemplate(ConnectionFactory connectionFactory) {
        RabbitTemplate template = new RabbitTemplate(connectionFactory);
        template.setMandatory(true);
        template.setReturnsCallback(returned -> log.warn(
                "UNROUTABLE message: exchange={} routingKey={} replyText={} body={}",
                returned.getExchange(),
                returned.getRoutingKey(),
                returned.getReplyText(),
                returned.getMessage().getBody().length + " bytes"));
        return template;
    }
}