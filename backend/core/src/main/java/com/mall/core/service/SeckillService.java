package com.mall.core.service;

import com.mall.infra.entity.Order;
import com.mall.infra.entity.Product;
import com.mall.infra.kafka.OrderEventProducer;
import com.mall.infra.repository.OrderRepository;
import com.mall.infra.repository.ProductRepository;
import org.redisson.api.RLock;
import org.redisson.api.RedissonClient;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.concurrent.TimeUnit;

@Service
public class SeckillService {

    private static final String LOCK_KEY_PREFIX = "seckill:lock:";

    private final RedissonClient redissonClient;
    private final ProductRepository productRepository;
    private final OrderRepository orderRepository;
    private final OrderEventProducer orderEventProducer;
    private final boolean useRedis;

    public SeckillService(ObjectProvider<RedissonClient> redissonProvider,
                          ProductRepository productRepository,
                          OrderRepository orderRepository,
                          ObjectProvider<OrderEventProducer> eventProvider) {
        this.redissonClient = redissonProvider.getIfAvailable();
        this.orderEventProducer = eventProvider.getIfAvailable();
        this.useRedis = this.redissonClient != null;
        this.productRepository = productRepository;
        this.orderRepository = orderRepository;
    }

    public Order doSeckill(Long productId, Long userId) {
        if (useRedis) {
            return doSeckillWithRedis(productId, userId);
        }
        return doSeckillLocal(productId, userId);
    }

    private Order doSeckillWithRedis(Long productId, Long userId) {
        String lockKey = LOCK_KEY_PREFIX + productId;
        RLock lock = redissonClient.getLock(lockKey);
        try {
            if (!lock.tryLock(2, 10, TimeUnit.SECONDS)) {
                throw new RuntimeException("系统繁忙，请稍后重试");
            }
            return doCreateOrder(productId, userId);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new RuntimeException("秒杀处理中断", e);
        } finally {
            if (lock.isHeldByCurrentThread()) {
                lock.unlock();
            }
        }
    }

    private synchronized Order doSeckillLocal(Long productId, Long userId) {
        return doCreateOrder(productId, userId);
    }

    private Order doCreateOrder(Long productId, Long userId) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new RuntimeException("商品不存在"));

        if (product.getStock() <= 0) {
            throw new RuntimeException("商品已售罄");
        }

        product.setStock(product.getStock() - 1);
        productRepository.save(product);

        BigDecimal amount = product.getPrice();
        Order order = new Order(productId, userId, amount, 1, "UNPAID");
        order = orderRepository.save(order);

        if (orderEventProducer != null) {
            orderEventProducer.sendOrderCreated(order.getId(), productId, userId);
        }

        return order;
    }

    @Transactional
    public void initProduct(Long productId, int stock) {
        productRepository.findById(productId).ifPresentOrElse(
                p -> p.setStock(stock),
                () -> { throw new RuntimeException("商品不存在"); }
        );
    }
}
