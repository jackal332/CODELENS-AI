package com.codebuddies.review.api;

import com.codebuddies.review.repo.UserAccountRepository;
import com.codebuddies.review.security.AuthPrincipal;
import jakarta.validation.constraints.NotBlank;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@Validated
public class MeController {

    private final UserAccountRepository users;
    private final WorkspaceService workspace;

    public MeController(UserAccountRepository users, WorkspaceService workspace) {
        this.users = users;
        this.workspace = workspace;
    }

    @GetMapping("/api/me")
    public Map<String, Object> me(@AuthenticationPrincipal AuthPrincipal principal) {
        return workspace.userView(users.findById(principal.userId()).orElseThrow());
    }

    @PatchMapping("/api/me")
    public Map<String, Object> update(@AuthenticationPrincipal AuthPrincipal principal,
                                      @RequestBody ProfileRequest request) {
        return workspace.updateMe(principal.userId(), request.displayName(), request.jobTitle(),
                request.timezone(), request.theme(), request.defaultLandingPage(), request.avatarUrl());
    }

    @PostMapping("/api/me/password")
    public Map<String, String> password(@AuthenticationPrincipal AuthPrincipal principal,
                                        @RequestBody PasswordRequest request) {
        workspace.changePassword(principal.userId(), request.currentPassword(), request.newPassword());
        return Map.of("message", "Password updated");
    }

    @GetMapping("/api/me/connected-accounts")
    public Map<String, Object> connectedAccounts(@AuthenticationPrincipal AuthPrincipal principal) {
        return workspace.getConnectedAccounts(principal.userId());
    }

    @PostMapping("/api/me/unlink-github")
    public Map<String, String> unlinkGithub(@AuthenticationPrincipal AuthPrincipal principal) {
        workspace.unlinkGithub(principal.userId());
        return Map.of("message", "GitHub account unlinked");
    }

    public record ProfileRequest(String displayName, String jobTitle, String timezone, String theme,
                                 String defaultLandingPage, String avatarUrl) {
    }

    public record PasswordRequest(@NotBlank String currentPassword, @NotBlank String newPassword) {
    }
}
