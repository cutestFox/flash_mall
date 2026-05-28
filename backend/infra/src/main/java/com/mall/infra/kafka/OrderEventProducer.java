package com.mall.infra.kafka;

import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

@Component
public class OrderEventProducer {

    private final KafkaTemplate<String, Object> kafkaTemplate;

    public OrderEventProducer(KafkaTemplate<String, Object> kafkaTemplate) {
        this.kafkaTemplate = kafkaTemplate;
    }

    public void sendOrderCreated(Long orderId, Long productId, Long userId) {
        OrderCreatedEvent event = new OrderCreatedEvent(orderId, productId, userId);
        kafkaTemplate.send("mall-order-created", String.valueOf(orderId), event);
    }

    public record OrderCreatedEvent(Long orderId, Long productId, Long userId) {}
}
