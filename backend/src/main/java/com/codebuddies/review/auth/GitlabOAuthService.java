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
public class GitlabOAuthService {

    private final AppProperties properties;
    private final AesGcmEncryptor encryptor;
    private final RestClient restClient;
    private final UserAccountRepository userRepo;

    public GitlabOAuthService(AppProperties properties, AesGcmEncryptor encryptor, RestClient restClient,
                             UserAccountRepository userRepo) {
        this.properties = properties;
        this.encryptor = encryptor;
        this.restClient = restClient;
        this.userRepo = userRepo;
    }

    public String loginRedirectUrl(String state) {
        if (properties.getGitlab().getClientId() == null || properties.getGitlab().getClientId().isBlank()) {
            throw new ResponseStatusException(HttpStatus.NOT_IMPLEMENTED, "GitLab OAuth is not configured");
        }
        return UriComponentsBuilder.fromUriString("https://gitlab.com/oauth/authorize")
                .queryParam("client_id", properties.getGitlab().getClientId())
                .queryParam("redirect_uri", properties.getGitlab().getOauthRedirect())
                .queryParam("response_type", "code")
                .queryParam("scope", "read_user")
                .queryParam("state", URLEncoder.encode(state, StandardCharsets.UTF_8))
                .build(true)
                .toUriString();
    }

    public void handleCallback(String code, String state, String ipAddress) {
        // Exchange code for access token
        TokenResponse tokenResponse = exchangeCodeForToken(code);
        
        // Get GitLab user info
        Map<String, Object> userInfo = fetchUserInfo(tokenResponse.accessToken());
        String gitlabLogin = (String) userInfo.get("username");
        String avatarUrl = (String) userInfo.get("avatar_url");
        
        // Parse state to get user ID
        UUID userId = parseState(state);
        
        UserAccount user = userRepo.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        
        user.setGithubProviderId(gitlabLogin);  // Store GitLab login as provider ID
        user.setGithubAccessToken(encryptor.encrypt(tokenResponse.accessToken()));
        user.setGithubAvatarUrl(avatarUrl);
        userRepo.save(user);
    }

    private TokenResponse exchangeCodeForToken(String code) {
        try {
            Map<String, String> request = Map.of(
                    "client_id", properties.getGitlab().getClientId(),
                    "client_secret", properties.getGitlab().getClientSecret(),
                    "code", code,
                    "grant_type", "authorization_code",
                    "redirect_uri", properties.getGitlab().getOauthRedirect()
            );

            Map<String, Object> response = restClient.post()
                    .uri("https://gitlab.com/oauth/token")
                    .body(request)
                    .retrieve()
                    .body(Map.class);

            String accessToken = (String) response.get("access_token");
            String error = (String) response.get("error");
            
            if (error != null) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "GitLab OAuth failed: " + error);
            }
            
            return new TokenResponse(accessToken);
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Failed to exchange code for token: " + ex.getMessage());
        }
    }

    private Map<String, Object> fetchUserInfo(String accessToken) {
        try {
            return restClient.get()
                    .uri("https://gitlab.com/api/v4/user")
                    .header("PRIVATE-TOKEN", accessToken)
                    .retrieve()
                    .body(Map.class);
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Failed to fetch GitLab user info: " + ex.getMessage());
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
