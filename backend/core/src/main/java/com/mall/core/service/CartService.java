package com.mall.core.service;

import com.mall.infra.entity.CartItem;
import com.mall.infra.entity.Product;
import com.mall.infra.repository.CartRepository;
import com.mall.infra.repository.ProductRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class CartService {

    private final CartRepository cartRepository;
    private final ProductRepository productRepository;

    public CartService(CartRepository cartRepository, ProductRepository productRepository) {
        this.cartRepository = cartRepository;
        this.productRepository = productRepository;
    }

    @Transactional
    public CartItem addItem(Long userId, Long productId, Integer quantity) {
        productRepository.findById(productId)
                .orElseThrow(() -> new RuntimeException("商品不存在"));

        return cartRepository.findByUserIdAndProductId(userId, productId)
                .map(item -> {
                    item.setQuantity(item.getQuantity() + quantity);
                    return cartRepository.save(item);
                })
                .orElseGet(() -> cartRepository.save(new CartItem(userId, productId, quantity)));
    }

    @Transactional
    public CartItem updateQuantity(Long userId, Long productId, Integer quantity) {
        CartItem item = cartRepository.findByUserIdAndProductId(userId, productId)
                .orElseThrow(() -> new RuntimeException("购物车中未找到该商品"));
        item.setQuantity(quantity);
        return cartRepository.save(item);
    }

    @Transactional
    public void removeItem(Long userId, Long productId) {
        CartItem item = cartRepository.findByUserIdAndProductId(userId, productId)
                .orElseThrow(() -> new RuntimeException("购物车中未找到该商品"));
        cartRepository.delete(item);
    }

    public List<CartItem> listItems(Long userId) {
        return cartRepository.findByUserId(userId);
    }

    public int countItems(Long userId) {
        return cartRepository.countByUserId(userId);
    }

    @Transactional
    public void clearCart(Long userId) {
        cartRepository.deleteByUserId(userId);
    }
}
