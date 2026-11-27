package com.shreejal.exchange.controller;

import com.shreejal.exchange.dto.AuthResponse;
import com.shreejal.exchange.dto.LoginRequest;
import com.shreejal.exchange.dto.RegisterRequest;
import com.shreejal.exchange.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final com.shreejal.exchange.service.RateLimitService rateLimitService;

    public AuthController(AuthService authService, com.shreejal.exchange.service.RateLimitService rateLimitService) {
        this.authService = authService;
        this.rateLimitService = rateLimitService;
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest req) {
        if (!rateLimitService.allowRequest("auth:register:" + req.username(), 5, 60)) {
            throw new com.shreejal.exchange.exception.RateLimitExceededException("Too many registration attempts. Please wait a minute.");
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.register(req));
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest req) {
        if (!rateLimitService.allowRequest("auth:login:" + req.username(), 10, 60)) {
            throw new com.shreejal.exchange.exception.RateLimitExceededException("Too many login attempts. Please wait a minute.");
        }
        return authService.login(req);
    }
}