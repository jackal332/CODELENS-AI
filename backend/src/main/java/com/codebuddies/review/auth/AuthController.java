package com.codebuddies.review.auth;

import com.codebuddies.review.security.AuthPrincipal;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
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

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/auth")
@Validated
public class AuthController {

    private final AuthService authService;
    private final AccountService accountService;
    private final GithubOAuthService githubOAuthService;
    private final GitlabOAuthService gitlabOAuthService;
    private final GoogleOAuthService googleOAuthService;

    public AuthController(AuthService authService, AccountService accountService, GithubOAuthService githubOAuthService,
                         GitlabOAuthService gitlabOAuthService, GoogleOAuthService googleOAuthService) {
        this.authService = authService;
        this.accountService = accountService;
        this.githubOAuthService = githubOAuthService;
        this.gitlabOAuthService = gitlabOAuthService;
        this.googleOAuthService = googleOAuthService;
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

    @PostMapping("/register")
    public AuthService.TokenResponse register(@RequestBody RegisterRequest request) {
        return accountService.register(request.organizationName(), request.displayName(), request.email(), request.password());
    }

    @PostMapping("/forgot-password")
    public java.util.Map<String, String> forgotPassword(@RequestBody EmailRequest request) {
        return accountService.forgotPassword(request.email());
    }

    @PostMapping("/reset-password")
    public java.util.Map<String, String> resetPassword(@RequestBody ResetPasswordRequest request) {
        return accountService.resetPassword(request.token(), request.password());
    }

    @GetMapping("/invitations/{token}")
    public java.util.Map<String, Object> invitation(@PathVariable String token) {
        return accountService.peekInvitation(token);
    }

    @PostMapping("/accept-invitation")
    public AuthService.TokenResponse acceptInvitation(@RequestBody AcceptInvitationRequest request) {
        return accountService.acceptInvitation(request.token(), request.displayName(), request.password());
    }

    @GetMapping("/oauth/{provider}/login")
    public Map<String, String> oauthLogin(@PathVariable String provider,
                                   @AuthenticationPrincipal AuthPrincipal principal) {
        // This endpoint handles OAuth for both signup and login
        // If authenticated → connecting provider to existing account
        // If not authenticated → will auto-create new account on callback
        
        System.out.println("DEBUG: OAuth initiated for provider: " + provider + 
                         ", authenticated=" + (principal != null));
        
        // Generate state parameter (not used for user identification anymore, just for CSRF protection)
        String state = UUID.randomUUID().toString();
        
        String redirectUrl = switch (provider.toLowerCase()) {
            case "github" -> githubOAuthService.loginRedirectUrl(state);
            case "gitlab" -> gitlabOAuthService.loginRedirectUrl(state);
            case "google" -> googleOAuthService.loginRedirectUrl(state);
            default -> throw new ResponseStatusException(HttpStatus.NOT_IMPLEMENTED, "Provider " + provider + " is not supported");
        };
        
        return Map.of("redirectUrl", redirectUrl);
    }

    @GetMapping("/oauth/{provider}/authorize")
    public RedirectView oauthAuthorize(@PathVariable String provider,
                                       @RequestParam String repo,
                                       @AuthenticationPrincipal AuthPrincipal principal) {
        // Currently only GitHub supports repo authorization
        if (!"github".equalsIgnoreCase(provider)) {
            throw new ResponseStatusException(HttpStatus.NOT_IMPLEMENTED, "Repository authorization only supported for GitHub");
        }
        return new RedirectView(githubOAuthService.repoAuthorizeRedirectUrl(principal.userId(), repo));
    }

    @GetMapping("/oauth/{provider}/callback")
    public RedirectView callback(@PathVariable String provider,
                                 @RequestParam String code,
                                 @RequestParam String state,
                                 @AuthenticationPrincipal AuthPrincipal principal,
                                 HttpServletRequest request) {
        try {
            System.out.println("DEBUG: OAuth callback received for provider: " + provider + ", state: " + state);
            
            String userEmail = null;
            switch (provider.toLowerCase()) {
                case "github" -> userEmail = githubOAuthService.handleCallback(code, state, request.getRemoteAddr(), 
                                                                   principal != null ? principal.userId().toString() : null).getEmail();
                case "gitlab" -> userEmail = gitlabOAuthService.handleCallback(code, state, request.getRemoteAddr()).getEmail();
                case "google" -> userEmail = googleOAuthService.handleCallback(code, state, request.getRemoteAddr()).getEmail();
                default -> throw new ResponseStatusException(HttpStatus.NOT_IMPLEMENTED, "Provider not supported");
            }
            
            System.out.println("DEBUG: OAuth callback successful for provider: " + provider + ", email: " + userEmail);
            // BUG FIX: the provider service already committed the user in its own
            // transaction; loginWithOAuth() below runs in a fresh transaction and sees it
            // immediately. The old Thread.sleep(100) "delay" hack was pointless.
            
            // Auto-login the user via OAuth
            System.out.println("DEBUG: Auto-logging in user: " + userEmail);
            AuthService.TokenResponse tokens = authService.loginWithOAuth(userEmail);
            String accessToken = tokens.accessToken();
            String refreshToken = tokens.refreshToken();
            
            // URL encode the tokens to avoid issues with special characters
            String encodedAccessToken = java.net.URLEncoder.encode(accessToken, java.nio.charset.StandardCharsets.UTF_8);
            String encodedRefreshToken = java.net.URLEncoder.encode(refreshToken, java.nio.charset.StandardCharsets.UTF_8);
            
            System.out.println("DEBUG: Generated JWT tokens for user: " + userEmail);
            
            // Redirect to oauth-success page with tokens
            String redirectUrl = authService.frontendBaseUrl() + "/oauth-success?accessToken=" + encodedAccessToken + 
                                "&refreshToken=" + encodedRefreshToken + "&provider=" + provider;
            System.out.println("DEBUG: Redirecting to oauth-success");
            return new RedirectView(redirectUrl);
        } catch (Exception ex) {
            System.err.println("DEBUG: OAuth callback failed: " + ex.getMessage());
            ex.printStackTrace();
            String errorMessage = java.net.URLEncoder.encode(ex.getMessage(), java.nio.charset.StandardCharsets.UTF_8);
            return new RedirectView(authService.frontendBaseUrl() + "/login?error=" + errorMessage);
        }
    }

    public record LoginRequest(@Email @NotBlank String email, @NotBlank String password) {
    }

    public record EmailRequest(@Email @NotBlank String email) {
    }

    public record RefreshRequest(@NotBlank String refreshToken) {
    }

    public record RegisterRequest(@NotBlank String organizationName, @NotBlank String displayName,
                                 @Email @NotBlank String email, @NotBlank String password) {
    }

    public record ResetPasswordRequest(@NotBlank String token, @NotBlank String password) {
    }

    public record AcceptInvitationRequest(@NotBlank String token, String displayName, @NotBlank String password) {
    }
}
