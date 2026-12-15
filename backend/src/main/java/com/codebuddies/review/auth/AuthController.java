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
                                   @RequestParam(required = false) String userId,
                                   @AuthenticationPrincipal AuthPrincipal principal) {
        // Try to get user ID from either principal (if JWT is sent) or from query param
        UUID actualUserId = null;
        if (principal != null) {
            actualUserId = principal.userId();
            System.out.println("DEBUG: OAuth login - user authenticated via JWT: " + actualUserId);
        } else if (userId != null && !userId.isBlank()) {
            try {
                actualUserId = UUID.fromString(userId);
                System.out.println("DEBUG: OAuth login - user ID from query param: " + actualUserId);
            } catch (IllegalArgumentException e) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid user ID");
            }
        }
        
        if (actualUserId == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User must be authenticated to connect social account");
        }
        
        // Embed the user ID in the state parameter so it's available on callback
        String state = "login|" + actualUserId;
        System.out.println("DEBUG: OAuth login initiated for provider: " + provider + ", user: " + actualUserId);
        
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
        requireGithub(provider);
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
            
            switch (provider.toLowerCase()) {
                case "github" -> githubOAuthService.handleCallback(code, state, request.getRemoteAddr(), 
                                                                   principal != null ? principal.userId().toString() : null);
                case "gitlab" -> gitlabOAuthService.handleCallback(code, state, request.getRemoteAddr());
                case "google" -> googleOAuthService.handleCallback(code, state, request.getRemoteAddr());
                default -> throw new ResponseStatusException(HttpStatus.NOT_IMPLEMENTED, "Provider not supported");
            }
            
            System.out.println("DEBUG: OAuth callback successful for provider: " + provider);
            return new RedirectView("http://localhost:4200/profile/connected-accounts?provider=" + provider + "&status=success");
        } catch (Exception ex) {
            System.err.println("DEBUG: OAuth callback failed: " + ex.getMessage());
            ex.printStackTrace();
            return new RedirectView("http://localhost:4200/profile/connected-accounts?status=error&message=" + ex.getMessage());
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
