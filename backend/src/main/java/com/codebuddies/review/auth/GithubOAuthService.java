package com.codebuddies.review.auth;

import com.codebuddies.review.config.AppProperties;
import com.codebuddies.review.domain.Role;
import com.codebuddies.review.domain.Team;
import com.codebuddies.review.domain.UserAccount;
import com.codebuddies.review.domain.UserStatus;
import com.codebuddies.review.repo.TeamRepository;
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

    @Transactional
    public UserAccount handleCallback(String code, String state, String ipAddress, String currentUserId) {
        System.out.println("DEBUG [GitHub]: OAuth callback - state=" + state);
        
        // Exchange code for access token
        TokenResponse tokenResponse = exchangeCodeForToken(code);
        
        // Get GitHub user info
        Map<String, Object> userInfo = fetchUserInfo(tokenResponse.accessToken());
        String githubLogin = (String) userInfo.get("login");
        String githubEmail = (String) userInfo.get("email");
        String avatarUrl = (String) userInfo.get("avatar_url");
        
        System.out.println("DEBUG [GitHub]: User email from GitHub=" + githubEmail + ", login=" + githubLogin);
        
        // BUG FIX #1: Providers can return a null/blank email (GitHub "Keep my email
        // addresses private", unverified Google/GitLab accounts). UserAccount.create() then
        // violated the NOT NULL users.email column and the whole transaction rolled back ->
        // "user is not added to the database". Resolve a usable email first.
        if (githubEmail == null || githubEmail.isBlank()) {
            githubEmail = resolveFallbackEmail(tokenResponse.accessToken(), githubLogin, String.valueOf(userInfo.get("id")));
        }
        if (githubEmail == null || githubEmail.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Your GitHub account has no usable email address. Please verify an email on your profile and try again.");
        }

        // BUG FIX #2: match by provider id FIRST, then by email. The old lookup was email-only,
        // so the same identity could collide with the UNIQUE github_provider_id column (e.g. after
        // an email change), save() threw, and nothing was persisted.
        UserAccount user = userRepo.findByGithubProviderId(githubLogin)
                .orElseGet(() -> userRepo.findByEmailIgnoreCase(githubEmail).orElse(null));
        
        if (user == null) {
            // CREATE new user for OAuth - register as TEAM_LEAD
            user = UserAccount.create(githubEmail, null, githubLogin, Role.TEAM_LEAD, null);
            System.out.println("DEBUG [GitHub]: Creating new user as TEAM_LEAD - email=" + githubEmail + ", id=" + user.getId());
        } else {
            System.out.println("DEBUG [GitHub]: User already exists - email=" + user.getEmail() + ", id=" + user.getId());
            if (!githubEmail.equalsIgnoreCase(user.getEmail())) {
                user.setEmail(githubEmail);
            }
        }
        
        // Update OAuth provider info
        user.setGithubProviderId(githubLogin);
        user.setGithubAccessToken(encryptor.encrypt(tokenResponse.accessToken()));
        user.setGithubAvatarUrl(avatarUrl);
        user.setAvatarUrl(avatarUrl);

    /**
     * Fallback when GitHub hides the primary email: use a verified email from
     * /user/emails, otherwise synthesise the stable privacy-masked
     * <id>+<login>@users.noreply.github.com address.
     */
    @SuppressWarnings("unchecked")
    private String resolveFallbackEmail(String accessToken, String login, String id) {
        try {
            java.util.List<Map<String, Object>> emails = restClient.get()
                    .uri("https://api.github.com/user/emails")
                    .header("Authorization", "Bearer " + accessToken)
                    .header("Accept", "application/vnd.github.v3+json")
                    .retrieve()
                    .body(java.util.List.class);
            if (emails != null) {
                String fallback = null;
                for (Map<String, Object> e : emails) {
                    String addr = (String) e.get("email");
                    if (addr == null) continue;
                    if (Boolean.TRUE.equals(e.get("primary")) && Boolean.TRUE.equals(e.get("verified"))) {
                        return addr;
                    }
                    if (fallback == null && Boolean.TRUE.equals(e.get("verified"))) fallback = addr;
                }
                if (fallback != null) return fallback;
            }
        } catch (Exception ignored) {
            // fall through to the noreply address
        }
        if (login != null && id != null && !"null".equals(id)) {
            return id + "+" + login + "@users.noreply.github.com";
        }
        return null;
    }
        
        System.out.println("DEBUG [GitHub]: Saving user to database");
        UserAccount savedUser = userRepo.save(user);
        System.out.println("DEBUG [GitHub]: User saved successfully - id=" + savedUser.getId() + ", email=" + savedUser.getEmail());
        
        // Verify user was actually saved by querying
        UserAccount verifyUser = userRepo.findByEmailIgnoreCase(githubEmail).orElse(null);
        if (verifyUser == null) {
            System.err.println("ERROR [GitHub]: User not found after save! Email=" + githubEmail);
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to save user to database");
        }
        System.out.println("DEBUG [GitHub]: User verified in database - id=" + verifyUser.getId() + ", role=" + verifyUser.getRole());
        
        return verifyUser;  // Return the verified user object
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
                try {
                    return new CallbackIntent("login", UUID.fromString(userId), null);
                } catch (IllegalArgumentException e) {
                    // If not a UUID, it's just a signup flow
                    return new CallbackIntent("signup", UUID.randomUUID(), null);
                }
            }
            if (state.startsWith("signup|")) {
                // Format: "signup|<sessionId>"
                String sessionId = state.substring("signup|".length());
                return new CallbackIntent("signup", UUID.fromString(sessionId), null);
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

