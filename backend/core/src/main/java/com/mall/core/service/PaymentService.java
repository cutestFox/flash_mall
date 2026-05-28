package com.mall.core.service;

import com.mall.infra.entity.Order;
import com.mall.infra.entity.Payment;
import com.mall.infra.repository.OrderRepository;
import com.mall.infra.repository.PaymentRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

@Service
public class PaymentService {

    private static final Logger log = LoggerFactory.getLogger(PaymentService.class);

    private final PaymentRepository paymentRepository;
    private final OrderRepository orderRepository;

    public PaymentService(PaymentRepository paymentRepository, OrderRepository orderRepository) {
        this.paymentRepository = paymentRepository;
        this.orderRepository = orderRepository;
    }

    @Transactional
    public Payment createPayment(Long orderId, Long userId, String method) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new RuntimeException("订单不存在"));

        if (!order.getUserId().equals(userId)) {
            throw new RuntimeException("无权操作此订单");
        }

        if (!"UNPAID".equals(order.getStatus())) {
            throw new RuntimeException("订单状态不允许支付");
        }

        Payment payment = new Payment(orderId, userId, order.getAmount(), method, "PENDING");
        payment.setTradeNo("MOCK" + UUID.randomUUID().toString().replace("-", "").substring(0, 20).toUpperCase());
        payment = paymentRepository.save(payment);

        log.info("创建支付单: paymentId={}, orderId={}, amount={}, method={}", payment.getId(), orderId, order.getAmount(), method);
        return payment;
    }

    @Transactional
    public Payment processPayment(Long paymentId, Long userId) {
        Payment payment = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new RuntimeException("支付单不存在"));

        if (!payment.getUserId().equals(userId)) {
            throw new RuntimeException("无权操作此支付单");
        }

        if (!"PENDING".equals(payment.getStatus())) {
            throw new RuntimeException("支付单已处理");
        }

        payment.setStatus("SUCCESS");
        payment.setPaidAt(LocalDateTime.now());
        paymentRepository.save(payment);

        Order order = orderRepository.findById(payment.getOrderId()).orElseThrow();
        order.setStatus("PAID");
        orderRepository.save(order);

        log.info("支付成功: paymentId={}, orderId={}, tradeNo={}", paymentId, payment.getOrderId(), payment.getTradeNo());
        return payment;
    }

    public Payment getPaymentByOrderId(Long orderId) {
        return paymentRepository.findByOrderId(orderId).orElse(null);
    }
}
