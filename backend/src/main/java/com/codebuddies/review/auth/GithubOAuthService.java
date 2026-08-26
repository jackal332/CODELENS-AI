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

    public GithubOAuthService(AppProperties properties, AesGcmEncryptor encryptor) {
        this.properties = properties;
        this.encryptor = encryptor;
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

    public record CallbackIntent(String grant, UUID userId, String repoFullName) {
        public static CallbackIntent parse(String state, AesGcmEncryptor encryptor) {
            if ("login".equals(state)) {
                return new CallbackIntent("login", null, null);
            }
            String decoded = encryptor.decrypt(state);
            String[] parts = decoded.split("\\|");
            return new CallbackIntent(parts[2], UUID.fromString(parts[0]), parts[1]);
        }
    }
}
