package com.mall.api.dto;

public class CartItemResponse {
    private Long id;
    private Long userId;
    private Long productId;
    private String productName;
    private String productIcon;
    private java.math.BigDecimal productPrice;
    private Integer quantity;

    public CartItemResponse() {}

    public CartItemResponse(Long id, Long userId, Long productId, String productName, String productIcon,
                            java.math.BigDecimal productPrice, Integer quantity) {
        this.id = id;
        this.userId = userId;
        this.productId = productId;
        this.productName = productName;
        this.productIcon = productIcon;
        this.productPrice = productPrice;
        this.quantity = quantity;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }
    public Long getProductId() { return productId; }
    public void setProductId(Long productId) { this.productId = productId; }
    public String getProductName() { return productName; }
    public void setProductName(String productName) { this.productName = productName; }
    public String getProductIcon() { return productIcon; }
    public void setProductIcon(String productIcon) { this.productIcon = productIcon; }
    public java.math.BigDecimal getProductPrice() { return productPrice; }
    public void setProductPrice(java.math.BigDecimal productPrice) { this.productPrice = productPrice; }
    public Integer getQuantity() { return quantity; }
    public void setQuantity(Integer quantity) { this.quantity = quantity; }
}
