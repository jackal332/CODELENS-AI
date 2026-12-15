package com.codebuddies.review.auth;

import com.codebuddies.review.config.AppProperties;
import com.codebuddies.review.domain.UserAccount;
import com.codebuddies.review.repo.UserAccountRepository;
import com.codebuddies.review.security.AesGcmEncryptor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.util.UriComponentsBuilder;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.UUID;

@Service
public class GoogleOAuthService {

    private final AppProperties properties;
    private final AesGcmEncryptor encryptor;
    private final RestClient restClient;
    private final UserAccountRepository userRepo;

    public GoogleOAuthService(AppProperties properties, AesGcmEncryptor encryptor, RestClient restClient,
                             UserAccountRepository userRepo) {
        this.properties = properties;
        this.encryptor = encryptor;
        this.restClient = restClient;
        this.userRepo = userRepo;
    }

    public String loginRedirectUrl(String state) {
        if (properties.getGoogle().getClientId() == null || properties.getGoogle().getClientId().isBlank()) {
            throw new ResponseStatusException(HttpStatus.NOT_IMPLEMENTED, "Google OAuth is not configured");
        }
        return UriComponentsBuilder.fromUriString("https://accounts.google.com/o/oauth2/v2/auth")
                .queryParam("client_id", properties.getGoogle().getClientId())
                .queryParam("redirect_uri", properties.getGoogle().getOauthRedirect())
                .queryParam("response_type", "code")
                .queryParam("scope", "openid email profile")
                .queryParam("access_type", "offline")
                .queryParam("prompt", "consent")
                .queryParam("state", URLEncoder.encode(state, StandardCharsets.UTF_8))
                .build(true)
                .toUriString();
    }

    public void handleCallback(String code, String state, String ipAddress) {
        // Exchange code for access token
        TokenResponse tokenResponse = exchangeCodeForToken(code);
        
        // Get Google user info
        Map<String, Object> userInfo = fetchUserInfo(tokenResponse.accessToken());
        String googleId = (String) userInfo.get("sub");
        String avatarUrl = (String) userInfo.get("picture");
        String email = (String) userInfo.get("email");
        
        // Parse state to get user ID
        UUID userId = parseState(state);
        
        UserAccount user = userRepo.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        
        user.setGithubProviderId(googleId);  // Store Google ID as provider ID
        user.setGithubAccessToken(encryptor.encrypt(tokenResponse.accessToken()));
        user.setGithubAvatarUrl(avatarUrl);
        userRepo.save(user);
    }

    private TokenResponse exchangeCodeForToken(String code) {
        try {
            Map<String, String> request = Map.of(
                    "client_id", properties.getGoogle().getClientId(),
                    "client_secret", properties.getGoogle().getClientSecret(),
                    "code", code,
                    "grant_type", "authorization_code",
                    "redirect_uri", properties.getGoogle().getOauthRedirect()
            );

            Map<String, Object> response = restClient.post()
                    .uri("https://oauth2.googleapis.com/token")
                    .body(request)
                    .retrieve()
                    .body(Map.class);

            String accessToken = (String) response.get("access_token");
            String error = (String) response.get("error");
            
            if (error != null) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Google OAuth failed: " + error);
            }
            
            return new TokenResponse(accessToken);
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Failed to exchange code for token: " + ex.getMessage());
        }
    }

    private Map<String, Object> fetchUserInfo(String accessToken) {
        try {
            return restClient.get()
                    .uri("https://openidconnect.googleapis.com/v1/userinfo")
                    .header("Authorization", "Bearer " + accessToken)
                    .retrieve()
                    .body(Map.class);
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Failed to fetch Google user info: " + ex.getMessage());
        }
    }

    private UUID parseState(String state) {
        // Parse format: "login|<userId>"
        if (state.startsWith("login|")) {
            return UUID.fromString(state.substring("login|".length()));
        }
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid state parameter");
    }

    private record TokenResponse(String accessToken) {
    }
}
