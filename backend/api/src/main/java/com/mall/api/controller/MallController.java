package com.mall.api.controller;

import com.mall.api.dto.ApiResponse;
import com.mall.api.dto.ProductRequest;
import com.mall.api.dto.SeckillRequest;
import com.mall.core.service.SeckillService;
import com.mall.infra.entity.Order;
import com.mall.infra.entity.Product;
import com.mall.infra.repository.OrderRepository;
import com.mall.infra.repository.ProductRepository;
import com.mall.infra.security.JwtUserPrincipal;
import org.springframework.data.domain.Sort;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class MallController {

    private final SeckillService seckillService;
    private final ProductRepository productRepository;
    private final OrderRepository orderRepository;

    public MallController(SeckillService seckillService,
                          ProductRepository productRepository,
                          OrderRepository orderRepository) {
        this.seckillService = seckillService;
        this.productRepository = productRepository;
        this.orderRepository = orderRepository;
    }

    @GetMapping("/products")
    public ApiResponse<List<Product>> listProducts(@RequestParam(required = false) String keyword) {
        if (keyword != null && !keyword.isBlank()) {
            return ApiResponse.ok(productRepository.findByNameContainingIgnoreCase(keyword));
        }
        return ApiResponse.ok(productRepository.findAll());
    }

    @GetMapping("/products/{id}")
    public ApiResponse<Product> getProduct(@PathVariable Long id) {
        return productRepository.findById(id)
                .map(ApiResponse::ok)
                .orElse(ApiResponse.fail("商品不存在"));
    }

    @PostMapping("/products")
    public ApiResponse<Product> createProduct(@RequestBody ProductRequest req) {
        Product product = new Product(req.name(), req.price(), req.stock());
        return ApiResponse.ok("商品创建成功", productRepository.save(product));
    }

    @PostMapping("/seckill")
    public ApiResponse<Order> seckill(@RequestBody SeckillRequest req,
                                      @AuthenticationPrincipal JwtUserPrincipal principal) {
        Long userId = principal != null ? principal.userId() : req.userId();
        if (req.productId() == null || userId == null) {
            return ApiResponse.fail("参数缺失");
        }
        Order order = seckillService.doSeckill(req.productId(), userId);
        return ApiResponse.ok("秒杀成功", order);
    }

    @GetMapping("/orders")
    public ApiResponse<List<Order>> listOrders(@AuthenticationPrincipal JwtUserPrincipal principal,
                                               @RequestParam(required = false) String status) {
        if (status != null && !status.isBlank()) {
            return ApiResponse.ok(orderRepository.findByUserIdAndStatusOrderByCreatedAtDesc(principal.userId(), status));
        }
        return ApiResponse.ok(orderRepository.findByUserIdOrderByCreatedAtDesc(principal.userId()));
    }

    @GetMapping("/orders/all")
    public ApiResponse<List<Order>> listAllOrders() {
        return ApiResponse.ok(orderRepository.findAll(Sort.by(Sort.Direction.DESC, "createdAt")));
    }

    @GetMapping("/orders/{id}")
    public ApiResponse<Order> getOrder(@PathVariable Long id) {
        return orderRepository.findById(id)
                .map(ApiResponse::ok)
                .orElse(ApiResponse.fail("订单不存在"));
    }

    @PostMapping("/orders/{id}/cancel")
    public ApiResponse<Order> cancelOrder(@PathVariable Long id,
                                          @AuthenticationPrincipal JwtUserPrincipal principal) {
        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("订单不存在"));
        if (!order.getUserId().equals(principal.userId())) throw new RuntimeException("无权操作");
        if (!"UNPAID".equals(order.getStatus())) throw new RuntimeException("只能取消未支付的订单");
        order.setStatus("CANCELLED");
        return ApiResponse.ok("订单已取消", orderRepository.save(order));
    }

    @PostMapping("/orders/{id}/receive")
    public ApiResponse<Order> receiveOrder(@PathVariable Long id,
                                           @AuthenticationPrincipal JwtUserPrincipal principal) {
        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("订单不存在"));
        if (!order.getUserId().equals(principal.userId())) throw new RuntimeException("无权操作");
        if (!"SHIPPED".equals(order.getStatus())) throw new RuntimeException("订单状态不正确");
        order.setStatus("RECEIVED");
        return ApiResponse.ok("已确认收货", orderRepository.save(order));
    }
}
