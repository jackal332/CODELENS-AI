package com.codebuddies.review.auth;

import com.codebuddies.review.audit.AuditService;
import com.codebuddies.review.config.AppProperties;
import com.codebuddies.review.domain.LoginAttempt;
import com.codebuddies.review.domain.RefreshToken;
import com.codebuddies.review.domain.UserAccount;
import com.codebuddies.review.repo.LoginAttemptRepository;
import com.codebuddies.review.repo.RefreshTokenRepository;
import com.codebuddies.review.repo.UserAccountRepository;
import com.codebuddies.review.security.JwtService;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Map;
import java.util.UUID;

@Service
public class AuthService {

    private final UserAccountRepository users;
    private final RefreshTokenRepository refreshTokens;
    private final LoginAttemptRepository loginAttempts;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AppProperties properties;
    private final AuditService auditService;
    private final SecureRandom random = new SecureRandom();

    public AuthService(UserAccountRepository users, RefreshTokenRepository refreshTokens,
                       LoginAttemptRepository loginAttempts, PasswordEncoder passwordEncoder,
                       JwtService jwtService, AppProperties properties, AuditService auditService) {
        this.users = users;
        this.refreshTokens = refreshTokens;
        this.loginAttempts = loginAttempts;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.properties = properties;
        this.auditService = auditService;
    }

    @Transactional
    public TokenResponse login(String email, String password, String ip) {
        UserAccount user = users.findByEmailIgnoreCase(email).orElse(null);
        if (user == null) {
            loginAttempts.save(LoginAttempt.of(email, false, ip));
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid credentials");
        }
        if (user.isLocked()) {
            loginAttempts.save(LoginAttempt.of(email, false, ip));
            auditService.record(user.getId(), "LOGIN_LOCKED", "User", user.getId().toString(), Map.of("ip", ip));
            throw new ResponseStatusException(HttpStatus.LOCKED, "Account locked after failed attempts");
        }
        if (user.getPasswordHash() == null || !passwordEncoder.matches(password, user.getPasswordHash())) {
            user.registerFailedLogin();
            users.save(user);
            loginAttempts.save(LoginAttempt.of(email, false, ip));
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid credentials");
        }
        user.registerSuccessfulLogin();
        users.save(user);
        loginAttempts.save(LoginAttempt.of(email, true, ip));
        auditService.record(user.getId(), "LOGIN_SUCCESS", "User", user.getId().toString(), Map.of("ip", ip));
        return issueTokens(user, UUID.randomUUID());
    }

    @Transactional
    public TokenResponse refresh(String refreshTokenValue) {
        String hash = hash(refreshTokenValue);
        RefreshToken existing = refreshTokens.findByTokenHash(hash)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid refresh token"));
        if (existing.isRevoked() || existing.isExpired()) {
            refreshTokens.revokeFamily(existing.getFamilyId());
            auditService.record(existing.getUserId(), "REFRESH_REUSE_OR_EXPIRED", "RefreshToken",
                    existing.getId().toString(), Map.of());
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Refresh token reuse detected or expired");
        }
        UserAccount user = users.findById(existing.getUserId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));
        TokenResponse next = issueTokens(user, existing.getFamilyId());
        existing.revoke();
        refreshTokens.save(existing);
        return next;
    }

    @Transactional
    public void logout(String refreshTokenValue) {
        refreshTokens.findByTokenHash(hash(refreshTokenValue)).ifPresent(token -> {
            token.revoke();
            refreshTokens.save(token);
            auditService.record(token.getUserId(), "LOGOUT", "RefreshToken", token.getId().toString(), Map.of());
        });
    }

    public TokenResponse issueTokens(UserAccount user, UUID familyId) {
        String access = jwtService.createAccessToken(
                user.getId(), user.getEmail(), user.getRole(),
                user.getTeam() == null ? null : user.getTeam().getId());
        byte[] raw = new byte[32];
        random.nextBytes(raw);
        String refresh = Base64.getUrlEncoder().withoutPadding().encodeToString(raw);
        RefreshToken stored = RefreshToken.issue(
                user.getId(),
                hash(refresh),
                familyId,
                Instant.now().plus(properties.getJwt().getRefreshTtl()));
        refreshTokens.save(stored);
        return new TokenResponse(access, refresh, "Bearer", properties.getJwt().getAccessTtl().toSeconds(),
                user.getEmail(), user.getRole().name(), user.getDisplayName());
    }

    private static String hash(String value) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    public record TokenResponse(String accessToken, String refreshToken, String tokenType, long expiresIn,
                                String email, String role, String displayName) {
    }
}
