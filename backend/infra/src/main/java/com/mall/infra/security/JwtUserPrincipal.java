package com.mall.infra.security;

public record JwtUserPrincipal(Long userId, String username, String role) {}
