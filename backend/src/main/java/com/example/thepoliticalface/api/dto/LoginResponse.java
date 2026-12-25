package com.example.thepoliticalface.api.dto;

public record LoginResponse(String accessToken, String tokenType, long expiresInSeconds, String role, String status) {
}
