package com.whatsappclone.services;

import com.whatsappclone.dto.AuthDtos.*;
import com.whatsappclone.dto.UserDto;
import com.whatsappclone.entities.RefreshToken;
import com.whatsappclone.entities.User;
import com.whatsappclone.exceptions.ApiException;
import com.whatsappclone.repositories.RefreshTokenRepository;
import com.whatsappclone.repositories.UserRepository;
import com.whatsappclone.security.JwtTokenProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;

// [COMPLETE] Register / login / refresh (with rotation) / logout.
@Service
public class AuthService {

    private final UserRepository users;
    private final RefreshTokenRepository refreshTokens;
    private final PasswordEncoder encoder;
    private final JwtTokenProvider jwt;
    private final long refreshTtlMs;
    private final SecureRandom random = new SecureRandom();

    public AuthService(UserRepository users, RefreshTokenRepository refreshTokens,
                       PasswordEncoder encoder, JwtTokenProvider jwt,
                       @Value("${app.jwt.refresh-token-ttl-ms}") long refreshTtlMs) {
        this.users = users;
        this.refreshTokens = refreshTokens;
        this.encoder = encoder;
        this.jwt = jwt;
        this.refreshTtlMs = refreshTtlMs;
    }

    @Transactional
    public AuthResponse register(RegisterRequest req) {
        if (users.existsByEmail(req.email()))   throw ApiException.conflict("Email already registered");
        if (users.existsByUsername(req.username())) throw ApiException.conflict("Username already taken");

        User user = User.builder()
                .username(req.username())
                .email(req.email())
                .password(encoder.encode(req.password()))
                .build();
        user = users.save(user);
        return issueTokens(user);
    }

    @Transactional
    public AuthResponse login(LoginRequest req) {
        User user = users.findByEmail(req.email())
                .orElseThrow(() -> ApiException.unauthorized("Invalid email or password"));
        if (!encoder.matches(req.password(), user.getPassword())) {
            throw ApiException.unauthorized("Invalid email or password");
        }
        return issueTokens(user);
    }

    @Transactional
    public TokenResponse refresh(RefreshRequest req) {
        RefreshToken stored = refreshTokens.findByToken(req.refreshToken())
                .orElseThrow(() -> ApiException.unauthorized("Invalid refresh token"));
        if (stored.isRevoked() || stored.getExpiresAt().isBefore(Instant.now())) {
            throw ApiException.unauthorized("Refresh token expired");
        }
        // rotation: revoke the used one, issue a fresh pair
        stored.setRevoked(true);
        refreshTokens.save(stored);
        AuthResponse tokens = issueTokens(stored.getUser());
        return new TokenResponse(tokens.accessToken(), tokens.refreshToken());
    }

    @Transactional
    public void logout(LogoutRequest req) {
        refreshTokens.findByToken(req.refreshToken()).ifPresent(t -> {
            t.setRevoked(true);
            refreshTokens.save(t);
        });
    }

    private AuthResponse issueTokens(User user) {
        String access = jwt.generateAccessToken(user.getId());
        String refresh = randomToken();
        refreshTokens.save(RefreshToken.builder()
                .user(user)
                .token(refresh)
                .expiresAt(Instant.now().plusMillis(refreshTtlMs))
                .build());
        return new AuthResponse(UserDto.from(user), access, refresh);
    }

    private String randomToken() {
        byte[] bytes = new byte[48];
        random.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}
