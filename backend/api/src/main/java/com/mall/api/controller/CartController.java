package com.mall.api.controller;

import com.mall.api.dto.ApiResponse;
import com.mall.api.dto.CartItemResponse;
import com.mall.core.service.CartService;
import com.mall.infra.entity.CartItem;
import com.mall.infra.entity.Product;
import com.mall.infra.repository.ProductRepository;
import com.mall.infra.security.JwtUserPrincipal;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/cart")
public class CartController {

    private final CartService cartService;
    private final ProductRepository productRepository;

    public CartController(CartService cartService, ProductRepository productRepository) {
        this.cartService = cartService;
        this.productRepository = productRepository;
    }

    private Long getUserId(Authentication auth) {
        return ((JwtUserPrincipal) auth.getPrincipal()).userId();
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<CartItemResponse>>> list(Authentication auth) {
        List<CartItem> items = cartService.listItems(getUserId(auth));
        List<Long> productIds = items.stream().map(CartItem::getProductId).toList();
        Map<Long, Product> productMap = productRepository.findAllById(productIds)
                .stream().collect(Collectors.toMap(Product::getId, p -> p));

        List<CartItemResponse> result = items.stream().map(item -> {
            Product p = productMap.get(item.getProductId());
            return new CartItemResponse(
                    item.getId(), item.getUserId(), item.getProductId(),
                    p != null ? p.getName() : "未知商品",
                    p != null ? getIcon(p.getName()) : "📦",
                    p != null ? p.getPrice() : java.math.BigDecimal.ZERO,
                    item.getQuantity()
            );
        }).toList();
        return ResponseEntity.ok(ApiResponse.ok(result));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<CartItem>> add(@RequestBody Map<String, Object> body, Authentication auth) {
        Long productId = Long.valueOf(body.get("productId").toString());
        Integer quantity = Integer.valueOf(body.getOrDefault("quantity", "1").toString());
        return ResponseEntity.ok(ApiResponse.ok(cartService.addItem(getUserId(auth), productId, quantity)));
    }

    @PutMapping
    public ResponseEntity<ApiResponse<CartItem>> update(@RequestBody Map<String, Object> body, Authentication auth) {
        Long productId = Long.valueOf(body.get("productId").toString());
        Integer quantity = Integer.valueOf(body.get("quantity").toString());
        return ResponseEntity.ok(ApiResponse.ok(cartService.updateQuantity(getUserId(auth), productId, quantity)));
    }

    @DeleteMapping("/{productId}")
    public ResponseEntity<ApiResponse<Void>> remove(@PathVariable Long productId, Authentication auth) {
        cartService.removeItem(getUserId(auth), productId);
        return ResponseEntity.ok(ApiResponse.ok(null));
    }

    @GetMapping("/count")
    public ResponseEntity<ApiResponse<Integer>> count(Authentication auth) {
        return ResponseEntity.ok(ApiResponse.ok(cartService.countItems(getUserId(auth))));
    }

    private String getIcon(String name) {
        if (name.contains("iPhone") || name.contains("华为") || name.contains("小米")) return "📱";
        if (name.contains("MacBook")) return "💻";
        if (name.contains("AirPods")) return "🎧";
        if (name.contains("PlayStation")) return "🎮";
        return "📦";
    }
}
