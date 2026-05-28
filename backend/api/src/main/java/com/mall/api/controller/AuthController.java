package com.mall.api.controller;

import com.mall.api.dto.ApiResponse;
import com.mall.api.dto.AuthRequest;
import com.mall.core.service.UserService;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserService userService;

    public AuthController(UserService userService) {
        this.userService = userService;
    }

    @PostMapping("/register")
    public ApiResponse<Map<String, Object>> register(@RequestBody AuthRequest req) {
        if (req.username() == null || req.username().isBlank()) {
            return ApiResponse.fail("用户名不能为空");
        }
        if (req.password() == null || req.password().length() < 6) {
            return ApiResponse.fail("密码至少6位");
        }
        if (req.email() == null || !req.email().contains("@")) {
            return ApiResponse.fail("请输入有效邮箱");
        }

        try {
            Map<String, Object> result = userService.register(req.username(), req.password(), req.email());
            return ApiResponse.ok("注册成功", result);
        } catch (RuntimeException e) {
            return ApiResponse.fail(e.getMessage());
        }
    }

    @PostMapping("/login")
    public ApiResponse<Map<String, Object>> login(@RequestBody AuthRequest req) {
        if (req.username() == null || req.password() == null) {
            return ApiResponse.fail("用户名和密码不能为空");
        }

        try {
            Map<String, Object> result = userService.login(req.username(), req.password());
            return ApiResponse.ok("登录成功", result);
        } catch (RuntimeException e) {
            return ApiResponse.fail(e.getMessage());
        }
    }

    @PostMapping("/validate")
    public ApiResponse<Map<String, Object>> validate(@RequestBody Map<String, String> body) {
        String token = body.get("token");
        if (token == null || token.isBlank()) {
            return ApiResponse.fail("Token 不能为空");
        }

        try {
            Map<String, Object> result = userService.validateToken(token);
            return ApiResponse.ok(result);
        } catch (RuntimeException e) {
            return ApiResponse.fail(e.getMessage());
        }
    }
}
