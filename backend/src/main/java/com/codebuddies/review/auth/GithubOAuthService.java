package com.codebuddies.review.auth;

import com.codebuddies.review.config.AppProperties;
import com.codebuddies.review.domain.Role;
import com.codebuddies.review.domain.Team;
import com.codebuddies.review.domain.UserAccount;
import com.codebuddies.review.repo.TeamRepository;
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
public class GithubOAuthService {

    private final AppProperties properties;
    private final AesGcmEncryptor encryptor;
    private final RestClient restClient;
    private final UserAccountRepository userRepo;

    public GithubOAuthService(AppProperties properties, AesGcmEncryptor encryptor, RestClient restClient,
                             UserAccountRepository userRepo) {
        this.properties = properties;
        this.encryptor = encryptor;
        this.restClient = restClient;
        this.userRepo = userRepo;
    }

    public String loginRedirectUrl(String state) {
        return authorizeUrl("user:email", state);
    }
    
    public String loginRedirectUrl() {
        return authorizeUrl("user:email", "login");
    }

    public String repoAuthorizeRedirectUrl(UUID userId, String repoFullName) {
        String state = encryptor.encrypt(userId + "|" + repoFullName + "|authorize");
        return authorizeUrl("repo", state);
    }

    private String authorizeUrl(String scope, String state) {
        if (properties.getGithub().getClientId() == null || properties.getGithub().getClientId().isBlank()) {
            throw new ResponseStatusException(HttpStatus.NOT_IMPLEMENTED, "GitHub OAuth is not configured");
        }
        return UriComponentsBuilder.fromUriString("https://github.com/login/oauth/authorize")
                .queryParam("client_id", properties.getGithub().getClientId())
                .queryParam("redirect_uri", properties.getGithub().getOauthRedirect())
                .queryParam("scope", scope)
                .queryParam("state", URLEncoder.encode(state, StandardCharsets.UTF_8))
                .build(true)
                .toUriString();
    }

    public void handleCallback(String code, String state, String ipAddress, String currentUserId) {
        CallbackIntent intent = CallbackIntent.parse(state, encryptor);
        
        // Exchange code for access token
        TokenResponse tokenResponse = exchangeCodeForToken(code);
        
        // Get GitHub user info
        Map<String, Object> userInfo = fetchUserInfo(tokenResponse.accessToken());
        String githubLogin = (String) userInfo.get("login");
        String avatarUrl = (String) userInfo.get("avatar_url");
        
        if ("login".equals(intent.grant())) {
            // For login intent, use the userId from state or from currentUserId
            UUID userId = intent.userId() != null ? intent.userId() : 
                         (currentUserId != null ? UUID.fromString(currentUserId) : null);
            
            if (userId == null) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User must be authenticated to connect GitHub");
            }
            UserAccount user = userRepo.findById(userId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
            user.setGithubProviderId(githubLogin);
            user.setGithubAccessToken(encryptor.encrypt(tokenResponse.accessToken()));
            user.setGithubAvatarUrl(avatarUrl);
            userRepo.save(user);
        } else if ("authorize".equals(intent.grant())) {
            // Link GitHub token to repository authorization
            UserAccount user = userRepo.findById(intent.userId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
            user.setGithubProviderId(githubLogin);
            user.setGithubAccessToken(encryptor.encrypt(tokenResponse.accessToken()));
            user.setGithubAvatarUrl(avatarUrl);
            userRepo.save(user);
        }
    }

    private TokenResponse exchangeCodeForToken(String code) {
        try {
            Map<String, String> request = Map.of(
                    "client_id", properties.getGithub().getClientId(),
                    "client_secret", properties.getGithub().getClientSecret(),
                    "code", code,
                    "redirect_uri", properties.getGithub().getOauthRedirect()
            );

            Map<String, Object> response = restClient.post()
                    .uri("https://github.com/login/oauth/access_token")
                    .header("Accept", "application/json")
                    .body(request)
                    .retrieve()
                    .body(Map.class);

            String accessToken = (String) response.get("access_token");
            String error = (String) response.get("error");
            
            if (error != null) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "GitHub OAuth failed: " + error);
            }
            
            return new TokenResponse(accessToken);
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Failed to exchange code for token: " + ex.getMessage());
        }
    }

    private Map<String, Object> fetchUserInfo(String accessToken) {
        try {
            return restClient.get()
                    .uri("https://api.github.com/user")
                    .header("Authorization", "Bearer " + accessToken)
                    .header("Accept", "application/vnd.github.v3+json")
                    .retrieve()
                    .body(Map.class);
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Failed to fetch GitHub user info: " + ex.getMessage());
        }
    }

    public record CallbackIntent(String grant, UUID userId, String repoFullName) {
        public static CallbackIntent parse(String state, AesGcmEncryptor encryptor) {
            if (state.startsWith("login|")) {
                // Format: "login|<userId>"
                String userId = state.substring("login|".length());
                return new CallbackIntent("login", UUID.fromString(userId), null);
            }
            if ("login".equals(state)) {
                return new CallbackIntent("login", null, null);
            }
            String decoded = encryptor.decrypt(state);
            String[] parts = decoded.split("\\|");
            return new CallbackIntent(parts[2], UUID.fromString(parts[0]), parts[1]);
        }
    }

    private record TokenResponse(String accessToken) {
    }
}

