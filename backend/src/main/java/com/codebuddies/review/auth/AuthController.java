package com.codebuddies.review.auth;

import com.codebuddies.review.security.AuthPrincipal;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.view.RedirectView;

@RestController
@RequestMapping("/api/auth")
@Validated
public class AuthController {

    private final AuthService authService;
    private final GithubOAuthService githubOAuthService;

    public AuthController(AuthService authService, GithubOAuthService githubOAuthService) {
        this.authService = authService;
        this.githubOAuthService = githubOAuthService;
    }

    @PostMapping("/login")
    public AuthService.TokenResponse login(@RequestBody LoginRequest request, HttpServletRequest http) {
        return authService.login(request.email(), request.password(), http.getRemoteAddr());
    }

    @PostMapping("/refresh")
    public AuthService.TokenResponse refresh(@RequestBody RefreshRequest request) {
        return authService.refresh(request.refreshToken());
    }

    @PostMapping("/logout")
    public void logout(@RequestBody RefreshRequest request) {
        authService.logout(request.refreshToken());
    }

    @GetMapping("/oauth/{provider}/login")
    public RedirectView oauthLogin(@PathVariable String provider) {
        requireGithub(provider);
        return new RedirectView(githubOAuthService.loginRedirectUrl());
    }

    @GetMapping("/oauth/{provider}/authorize")
    public RedirectView oauthAuthorize(@PathVariable String provider,
                                       @RequestParam String repo,
                                       @AuthenticationPrincipal AuthPrincipal principal) {
        requireGithub(provider);
        return new RedirectView(githubOAuthService.repoAuthorizeRedirectUrl(principal.userId(), repo));
    }

    @GetMapping("/oauth/{provider}/callback")
    public RedirectView callback(@PathVariable String provider) {
        requireGithub(provider);
        // Token exchange is completed once GitHub OAuth app credentials are configured.
        throw new ResponseStatusException(HttpStatus.NOT_IMPLEMENTED,
                "Complete GitHub OAuth token exchange after registering the GitHub App");
    }

    private void requireGithub(String provider) {
        if (!"github".equalsIgnoreCase(provider)) {
            throw new ResponseStatusException(HttpStatus.NOT_IMPLEMENTED, "Only GitHub is supported in MVP");
        }
    }

    public record LoginRequest(@Email @NotBlank String email, @NotBlank String password) {
    }

    public record RefreshRequest(@NotBlank String refreshToken) {
    }
}
