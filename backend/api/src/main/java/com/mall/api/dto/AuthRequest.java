package com.mall.api.dto;

public record AuthRequest(String username, String password, String email) {

    public static AuthRequest loginOf(String username, String password) {
        return new AuthRequest(username, password, null);
    }

    public static AuthRequest registerOf(String username, String password, String email) {
        return new AuthRequest(username, password, email);
    }
}
