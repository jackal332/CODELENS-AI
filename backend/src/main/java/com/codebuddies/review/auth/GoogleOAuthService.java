package com.codebuddies.review.auth;

import com.codebuddies.review.config.AppProperties;
import com.codebuddies.review.domain.Role;
import com.codebuddies.review.domain.UserAccount;
import com.codebuddies.review.domain.UserStatus;
import com.codebuddies.review.repo.UserAccountRepository;
import com.codebuddies.review.security.AesGcmEncryptor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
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
        String clientId = properties.getGoogle().getClientId();
        System.out.println("DEBUG: Google OAuth check - clientId: '" + clientId + "'");
        
        if (clientId == null || clientId.isBlank()) {
            System.out.println("DEBUG: Google OAuth NOT configured. App properties: " + properties.getGoogle());
            throw new ResponseStatusException(HttpStatus.NOT_IMPLEMENTED, "Google OAuth is not configured");
        }
        
        System.out.println("DEBUG: Google OAuth configured with clientId: " + clientId.substring(0, Math.min(10, clientId.length())) + "...");
        
        return UriComponentsBuilder.fromUriString("https://accounts.google.com/o/oauth2/v2/auth")
                .queryParam("client_id", clientId)
                .queryParam("redirect_uri", properties.getGoogle().getOauthRedirect())
                .queryParam("response_type", "code")
                .queryParam("scope", "openid email profile")  // Keep as single param with spaces
                .queryParam("access_type", "offline")
                .queryParam("prompt", "consent")
                .queryParam("state", state)  // Don't URL encode state here, UriComponentsBuilder does it
                .encode()  // Properly encode all parameters
                .toUriString();
    }

    @Transactional
    public UserAccount handleCallback(String code, String state, String ipAddress) {
        // Exchange code for access token
        TokenResponse tokenResponse = exchangeCodeForToken(code);
        
        // Get Google user info
        Map<String, Object> userInfo = fetchUserInfo(tokenResponse.accessToken());
        String googleId = (String) userInfo.get("sub");
        String avatarUrl = (String) userInfo.get("picture");
        String email = (String) userInfo.get("email");
        String name = (String) userInfo.get("name");
        
        System.out.println("DEBUG [Google]: OAuth callback - email=" + email + ", state=" + state);
        
        // Simple logic: check if user exists, if not create them
        UserAccount user = userRepo.findByEmailIgnoreCase(email).orElse(null);
        
        if (user == null) {
            // CREATE new user for OAuth - register as TEAM_LEAD
            String displayName = name != null ? name : email.split("@")[0];
            user = UserAccount.create(email, null, displayName, Role.TEAM_LEAD, null);
            System.out.println("DEBUG [Google]: Creating new user as TEAM_LEAD - email=" + email + ", id=" + user.getId());
        } else {
            System.out.println("DEBUG [Google]: User already exists - email=" + email + ", id=" + user.getId());
        }
        
        // Update OAuth provider info
        user.setGithubProviderId(googleId);
        user.setGithubAccessToken(encryptor.encrypt(tokenResponse.accessToken()));
        user.setGithubAvatarUrl(avatarUrl);
        
        System.out.println("DEBUG [Google]: Saving user to database");
        UserAccount savedUser = userRepo.save(user);
        System.out.println("DEBUG [Google]: User saved successfully - id=" + savedUser.getId() + ", email=" + savedUser.getEmail());
        
        // Verify user was actually saved by querying
        UserAccount verifyUser = userRepo.findByEmailIgnoreCase(email).orElse(null);
        if (verifyUser == null) {
            System.err.println("ERROR [Google]: User not found after save! Email=" + email);
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to save user to database");
        }
        System.out.println("DEBUG [Google]: User verified in database - id=" + verifyUser.getId() + ", role=" + verifyUser.getRole());
        
        return verifyUser;  // Return the verified user object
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
