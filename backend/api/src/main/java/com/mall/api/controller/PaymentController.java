package com.mall.api.controller;

import com.mall.api.dto.ApiResponse;
import com.mall.core.service.PaymentService;
import com.mall.infra.entity.Payment;
import com.mall.infra.security.JwtUserPrincipal;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/pay")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @PostMapping("/create/{orderId}")
    public ApiResponse<Payment> create(@PathVariable Long orderId,
                                       @RequestBody Map<String, String> body,
                                       @AuthenticationPrincipal JwtUserPrincipal principal) {
        String method = body.getOrDefault("method", "ALIPAY");
        Payment payment = paymentService.createPayment(orderId, principal.userId(), method);
        return ApiResponse.ok("创建支付成功", payment);
    }

    @PostMapping("/{paymentId}/pay")
    public ApiResponse<Payment> pay(@PathVariable Long paymentId,
                                    @AuthenticationPrincipal JwtUserPrincipal principal) {
        Payment payment = paymentService.processPayment(paymentId, principal.userId());
        return ApiResponse.ok("支付成功", payment);
    }

    @GetMapping("/order/{orderId}")
    public ApiResponse<Payment> getPaymentByOrder(@PathVariable Long orderId) {
        Payment payment = paymentService.getPaymentByOrderId(orderId);
        if (payment == null) return ApiResponse.fail("未找到支付单");
        return ApiResponse.ok(payment);
    }
}
