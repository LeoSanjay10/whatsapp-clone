package com.whatsappclone.dto;

import jakarta.validation.constraints.*;

// [COMPLETE] Auth request/response payloads (records).
public final class AuthDtos {
    private AuthDtos() {}

    public record RegisterRequest(
            @NotBlank @Size(min = 3, max = 50) String username,
            @NotBlank @Email String email,
            @NotBlank @Size(min = 8, max = 100) String password) {}

    public record LoginRequest(
            @NotBlank @Email String email,
            @NotBlank String password) {}

    public record RefreshRequest(@NotBlank String refreshToken) {}

    public record LogoutRequest(@NotBlank String refreshToken) {}

    public record AuthResponse(UserDto user, String accessToken, String refreshToken) {}

    public record TokenResponse(String accessToken, String refreshToken) {}
}
