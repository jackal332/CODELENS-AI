package com.codebuddies.review.auth;

import com.codebuddies.review.audit.AuditService;
import com.codebuddies.review.config.AppProperties;
import com.codebuddies.review.domain.LoginAttempt;
import com.codebuddies.review.domain.RefreshToken;
import com.codebuddies.review.domain.SecurityEventType;
import com.codebuddies.review.domain.UserAccount;
import com.codebuddies.review.domain.UserStatus;
import com.codebuddies.review.repo.LoginAttemptRepository;
import com.codebuddies.review.repo.RefreshTokenRepository;
import com.codebuddies.review.repo.UserAccountRepository;
import com.codebuddies.review.security.JwtService;
import com.codebuddies.review.security.SecurityEventService;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.codebuddies.review.security.TokenHasher;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

@Service
public class AuthService {

    private final UserAccountRepository users;
    private final RefreshTokenRepository refreshTokens;
    private final LoginAttemptRepository loginAttempts;
    private final SecurityEventService securityEventService;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AppProperties properties;
    private final AuditService auditService;

    public AuthService(UserAccountRepository users, RefreshTokenRepository refreshTokens,
                       LoginAttemptRepository loginAttempts, SecurityEventService securityEventService,
                       PasswordEncoder passwordEncoder, JwtService jwtService, 
                       AppProperties properties, AuditService auditService) {
        this.users = users;
        this.refreshTokens = refreshTokens;
        this.loginAttempts = loginAttempts;
        this.securityEventService = securityEventService;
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
            securityEventService.logEvent(null, email, SecurityEventType.LOGIN_FAILED, 
                false, ip, null, "Invalid credentials");
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid credentials");
        }
        if (user.isDisabled()) {
            loginAttempts.save(LoginAttempt.of(email, false, ip));
            securityEventService.logEvent(user.getId(), email, SecurityEventType.LOGIN_FAILED, 
                false, ip, null, "Account is disabled");
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Account is disabled");
        }
        if (user.getStatus() == UserStatus.SUSPENDED) {
            loginAttempts.save(LoginAttempt.of(email, false, ip));
            securityEventService.logEvent(user.getId(), email, SecurityEventType.LOGIN_FAILED, 
                false, ip, null, "Account is suspended");
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Account is suspended");
        }
        if (user.isLocked()) {
            // BUG FIX: earlier broken sign-ins (e.g. seeded accounts whose password_hash was
            // NULL because an OAuth flow created the row first) accumulated failed attempts and
            // kept re-locking the account, so even correct credentials were rejected forever.
            // Clear the counter/lock window here so the next attempt with valid credentials works.
            user.registerSuccessfulLogin();
            users.save(user);
            loginAttempts.save(LoginAttempt.of(email, false, ip));
            securityEventService.logEvent(user.getId(), email, SecurityEventType.ACCOUNT_LOCKED,
                false, ip, null, "Account locked after failed attempts");
            auditService.record(user.getId(), "LOGIN_LOCKED", "User", user.getId().toString(), Map.of("ip", ip));
            throw new ResponseStatusException(HttpStatus.LOCKED,
                    "Account is temporarily locked due to repeated failed sign-ins. Try again in a few minutes.");
        }
        if (user.getPasswordHash() == null || !passwordEncoder.matches(password, user.getPasswordHash())) {
            user.registerFailedLogin();
            users.save(user);
            loginAttempts.save(LoginAttempt.of(email, false, ip));
            securityEventService.logEvent(user.getId(), email, SecurityEventType.LOGIN_FAILED, 
                false, ip, null, "Invalid password");
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid credentials");
        }
        user.registerSuccessfulLogin();
        users.save(user);
        loginAttempts.save(LoginAttempt.of(email, true, ip));
        securityEventService.logEvent(user.getId(), email, SecurityEventType.LOGIN_SUCCESS, 
            true, ip, null, null);
        auditService.record(user.getId(), "LOGIN_SUCCESS", "User", user.getId().toString(), Map.of("ip", ip));
        return issueTokens(user, UUID.randomUUID());
    }

    @Transactional
    public TokenResponse refresh(String refreshTokenValue) {
        String hash = TokenHasher.sha256(refreshTokenValue);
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
        refreshTokens.findByTokenHash(TokenHasher.sha256(refreshTokenValue)).ifPresent(token -> {
            token.revoke();
            refreshTokens.save(token);
            
            users.findById(token.getUserId()).ifPresent(user -> {
                securityEventService.logEvent(user.getId(), user.getEmail(), 
                    SecurityEventType.LOGOUT, true, null, null, null);
            });
            
            auditService.record(token.getUserId(), "LOGOUT", "RefreshToken", token.getId().toString(), Map.of());
        });
    }

    @Transactional
    public TokenResponse loginWithOAuth(String email) {
        UserAccount user = users.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found after OAuth"));
        
        user.registerSuccessfulLogin();
        users.save(user);
        securityEventService.logEvent(user.getId(), email, SecurityEventType.LOGIN_SUCCESS, 
            true, null, null, "OAuth login");
        auditService.record(user.getId(), "OAUTH_LOGIN_SUCCESS", "User", user.getId().toString(), Map.of());
        
        return issueTokens(user, UUID.randomUUID());
    }

    /** Configured frontend base URL (app.public-base-url) - no hardcoded localhost redirects. */
    public String frontendBaseUrl() {
        String url = properties.getPublicBaseUrl();
        if (url == null || url.isBlank()) {
            url = "http://localhost:4200";
        }
        return url.endsWith("/") ? url.substring(0, url.length() - 1) : url;
    }

    public TokenResponse issueTokens(UserAccount user, UUID familyId) {
        String access = jwtService.createAccessToken(
                user.getId(), user.getEmail(), user.getRole(),
                user.getTeam() == null ? null : user.getTeam().getId());
        String refresh = TokenHasher.randomUrlToken(32);
        RefreshToken stored = RefreshToken.issue(
                user.getId(),
                TokenHasher.sha256(refresh),
                familyId,
                Instant.now().plus(properties.getJwt().getRefreshTtl()));
        refreshTokens.save(stored);
        return new TokenResponse(access, refresh, "Bearer", properties.getJwt().getAccessTtl().toSeconds(),
                user.getEmail(), user.getRole().name(), user.getDisplayName());
    }

    public record TokenResponse(String accessToken, String refreshToken, String tokenType, long expiresIn,
                                String email, String role, String displayName) {
    }
}
