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
        String clientId = properties.getGitlab().getClientId();
        System.out.println("DEBUG: GitLab OAuth check - clientId: '" + clientId + "'");
        
        if (clientId == null || clientId.isBlank()) {
            System.out.println("DEBUG: GitLab OAuth NOT configured. App properties: " + properties.getGitlab());
            throw new ResponseStatusException(HttpStatus.NOT_IMPLEMENTED, "GitLab OAuth is not configured");
        }
        
        System.out.println("DEBUG: GitLab OAuth configured with clientId: " + clientId.substring(0, Math.min(10, clientId.length())) + "...");
        
        return UriComponentsBuilder.fromUriString("https://gitlab.com/oauth/authorize")
                .queryParam("client_id", clientId)
                .queryParam("redirect_uri", properties.getGitlab().getOauthRedirect())
                .queryParam("response_type", "code")
                .queryParam("scope", "read_user")
                .queryParam("state", state)
                .encode()  // Properly encode all parameters
                .toUriString();
    }

    @Transactional
    public UserAccount handleCallback(String code, String state, String ipAddress) {
        // Exchange code for access token
        TokenResponse tokenResponse = exchangeCodeForToken(code);
        
        System.out.println("DEBUG [GitLab]: OAuth callback - state=" + state);
        
        // Get GitLab user info
        Map<String, Object> userInfo = fetchUserInfo(tokenResponse.accessToken());
        String gitlabLogin = (String) userInfo.get("username");
        String gitlabEmail = (String) userInfo.get("email");
        String avatarUrl = (String) userInfo.get("avatar_url");
        String name = (String) userInfo.get("name");
        
        System.out.println("DEBUG [GitLab]: User email from GitLab=" + gitlabEmail + ", login=" + gitlabLogin);
        
        // BUG FIX #1: Providers can return a null/blank email (GitHub "Keep my email
        // addresses private", unverified Google/GitLab accounts). UserAccount.create() then
        // violated the NOT NULL users.email column and the whole transaction rolled back ->
        // "user is not added to the database". Resolve a usable email first.
        if (gitlabEmail == null || gitlabEmail.isBlank()) {
            gitlabEmail = resolveFallbackEmail(tokenResponse.accessToken(), gitlabLogin, name);
        }
        if (gitlabEmail == null || gitlabEmail.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Your GitLab account has no usable email address. Please verify an email on your profile and try again.");
        }

        // BUG FIX #2: match by provider id FIRST, then by email. The old lookup was email-only,
        // so the same identity could collide with the UNIQUE github_provider_id column (e.g. after
        // an email change), save() threw, and nothing was persisted.
        UserAccount user = userRepo.findByGithubProviderId(gitlabLogin)
                .orElseGet(() -> userRepo.findByEmailIgnoreCase(gitlabEmail).orElse(null));
        
        if (user == null) {
            // CREATE new user for OAuth - register as TEAM_LEAD
            String displayName = name != null ? name : gitlabLogin;
            user = UserAccount.create(gitlabEmail, null, displayName, Role.TEAM_LEAD, null);
            System.out.println("DEBUG [GitLab]: Creating new user as TEAM_LEAD - email=" + gitlabEmail + ", id=" + user.getId());
        } else {
            System.out.println("DEBUG [GitLab]: User already exists - email=" + user.getEmail() + ", id=" + user.getId());
            if (!gitlabEmail.equalsIgnoreCase(user.getEmail())) {
                user.setEmail(gitlabEmail);
            }
        }
        
        // Update OAuth provider info
        user.setGithubProviderId(gitlabLogin);
        user.setGithubAccessToken(encryptor.encrypt(tokenResponse.accessToken()));
        user.setGithubAvatarUrl(avatarUrl);
        user.setAvatarUrl(avatarUrl);

        
        System.out.println("DEBUG [GitLab]: Saving user to database");
        UserAccount savedUser = userRepo.save(user);
        System.out.println("DEBUG [GitLab]: User saved successfully - id=" + savedUser.getId() + ", email=" + savedUser.getEmail());
        
        // Verify user was actually saved by querying
        UserAccount verifyUser = userRepo.findByEmailIgnoreCase(gitlabEmail).orElse(null);
        if (verifyUser == null) {
            System.err.println("ERROR [GitLab]: User not found after save! Email=" + gitlabEmail);
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to save user to database");
        }
        System.out.println("DEBUG [GitLab]: User verified in database - id=" + verifyUser.getId() + ", role=" + verifyUser.getRole());
        
        return verifyUser;  // Return the verified user object
    }



    /**
     * GitLab can hide the primary email on unverified/private profiles. Ask the API for it;
     * there is no safe synthetic address, so we may still return null (caller errors clearly).
     */
    @SuppressWarnings("unchecked")
    private String resolveFallbackEmail(String accessToken, String login, String name) {
        try {
            Map<String, Object> latest = fetchUserInfo(accessToken);
            String e = (String) latest.get("email");
            if (e != null && !e.isBlank()) return e;
            java.util.List<Map<String, Object>> emails = restClient.get()
                    .uri("https://gitlab.com/api/v4/user/emails")
                    .header("Authorization", "Bearer " + accessToken)
                    .retrieve()
                    .body(java.util.List.class);
            if (emails != null && !emails.isEmpty()) {
                Object first = emails.get(0).get("email");
                if (first != null) return first.toString();
            }
        } catch (Exception ignored) {
        }
        return null;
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
                    .header("Authorization", "Bearer " + accessToken)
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
