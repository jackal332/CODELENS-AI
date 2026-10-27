package com.codebuddies.review.api;

import com.codebuddies.review.auth.AccountService;
import com.codebuddies.review.domain.Invitation;
import com.codebuddies.review.domain.OrganizationSettings;
import com.codebuddies.review.domain.Role;
import com.codebuddies.review.domain.UserStatus;
import com.codebuddies.review.repo.LoginAttemptRepository;
import com.codebuddies.review.security.AuthPrincipal;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@Validated
public class AdminController {

    private final WorkspaceService workspace;
    private final AccountService accounts;
    private final LoginAttemptRepository loginAttempts;

    public AdminController(WorkspaceService workspace, AccountService accounts, LoginAttemptRepository loginAttempts) {
        this.workspace = workspace;
        this.accounts = accounts;
        this.loginAttempts = loginAttempts;
    }

    @GetMapping("/api/admin/overview")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> overview() {
        Map<String, Object> overview = new LinkedHashMap<>();
        overview.put("totalUsers", workspace.countUsers());
        overview.put("activeUsers7d", workspace.countActiveUsers());
        overview.put("disabledUsers", workspace.countDisabledUsers());
        overview.put("pendingInvitations", workspace.countPendingInvitations());
        overview.put("reposConnected", workspace.countConnectedRepos());
        overview.put("reposFailed", workspace.countFailedRepos());
        overview.put("prsReviewed30d", workspace.countPrsReviewed());
        overview.put("openCritical", workspace.countOpenCriticalFindings());
        overview.put("failedWebhooks24h", workspace.countFailedWebhooks());
        overview.put("aiSpendMonth", workspace.getAiSpendMonth());
        overview.put("aiBudget", workspace.getAiBudget());
        return overview;
    }

    @GetMapping("/api/users")
    @PreAuthorize("hasAnyRole('ADMIN','TEAM_LEAD')")
    public List<Map<String, Object>> users() {
        return workspace.listUsers();
    }

    @PatchMapping("/api/users/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','TEAM_LEAD')")
    public Map<String, Object> updateUser(@PathVariable UUID id, @RequestBody UserUpdateRequest request,
                                          @AuthenticationPrincipal AuthPrincipal principal) {
        // Team leads can only update members in their own team
        if (!principal.isAdmin()) {
            workspace.ensureUserInTeam(id, principal.teamId());
        }
        Role role = request.role() == null ? null : Role.valueOf(request.role());
        UserStatus status = request.status() == null
                ? (request.enabled() == null ? null : (request.enabled() ? UserStatus.ACTIVE : UserStatus.DISABLED))
                : UserStatus.valueOf(request.status());
        return workspace.updateUser(id, role, status, request.teamId(), request.displayName(), principal.userId());
    }

    @DeleteMapping("/api/users/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','TEAM_LEAD')")
    public void deleteUser(@PathVariable UUID id, @AuthenticationPrincipal AuthPrincipal principal) {
        // Team leads can only delete members from their own team
        if (!principal.isAdmin()) {
            workspace.ensureUserInTeam(id, principal.teamId());
        }
        workspace.deleteUser(id, principal.userId());
    }

    @PostMapping("/api/invitations")
    @PreAuthorize("hasAnyRole('ADMIN','TEAM_LEAD')")
    public Map<String, Object> invite(@RequestBody InviteRequest request,
                                      @AuthenticationPrincipal AuthPrincipal principal) {
        // Validate TEAM_LEAD can only invite as DEVELOPER
        if (!principal.isAdmin()) {
            Role requestedRole = Role.valueOf(request.role());
            if (requestedRole != Role.DEVELOPER) {
                throw new org.springframework.web.server.ResponseStatusException(
                        org.springframework.http.HttpStatus.FORBIDDEN,
                        "Team leads can only invite members as DEVELOPER role");
            }
        }
        AccountService.InvitationCreated created = accounts.createInvitation(
                principal.userId(), request.email(), Role.valueOf(request.role()), request.message());
        Map<String, Object> body = invitationView(created.invitation());
        body.put("inviteUrl", created.inviteUrl());
        return body;
    }

    @GetMapping("/api/invitations")
    @PreAuthorize("hasRole('ADMIN')")
    public List<Map<String, Object>> invitations() {
        return accounts.listInvitations().stream().map(this::invitationView).toList();
    }

    @PostMapping("/api/invitations/{id}/resend")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> resend(@PathVariable UUID id, @AuthenticationPrincipal AuthPrincipal principal) {
        AccountService.InvitationCreated created = accounts.resend(id, principal.userId());
        Map<String, Object> body = invitationView(created.invitation());
        body.put("inviteUrl", created.inviteUrl());
        return body;
    }

    @DeleteMapping("/api/invitations/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public void revoke(@PathVariable UUID id, @AuthenticationPrincipal AuthPrincipal principal) {
        accounts.revokeInvitation(id, principal.userId());
    }

    @GetMapping("/api/organization")
    public OrganizationSettings organization() {
        return workspace.organization();
    }

    @PutMapping("/api/organization")
    @PreAuthorize("hasRole('ADMIN')")
    public OrganizationSettings updateOrganization(@RequestBody OrgRequest request,
                                                   @AuthenticationPrincipal AuthPrincipal principal) {
        return workspace.updateOrganization(request.name(), request.logoUrl(), request.contactEmail(),
                request.idleTimeoutMinutes(), request.minPasswordLength(), request.defaultPassThreshold(),
                request.defaultBlockThreshold(), request.aiReviewDefault(), request.monthlyAiBudgetUsd(),
                principal.userId());
    }

    @GetMapping("/api/api-tokens")
    public List<Map<String, Object>> tokens(@AuthenticationPrincipal AuthPrincipal principal) {
        boolean org = principal.role() == Role.ADMIN;
        return workspace.listTokens(principal.userId(), org);
    }

    @PostMapping("/api/api-tokens")
    public Map<String, Object> createToken(@RequestBody TokenRequest request,
                                           @AuthenticationPrincipal AuthPrincipal principal) {
        boolean orgKey = Boolean.TRUE.equals(request.orgKey()) && principal.role() == Role.ADMIN;
        return workspace.createToken(principal.userId(), request.name(), request.scope(), orgKey, request.ttlDays());
    }

    @DeleteMapping("/api/api-tokens/{id}")
    public void revokeToken(@PathVariable UUID id, @AuthenticationPrincipal AuthPrincipal principal) {
        workspace.revokeToken(id, principal.userId());
    }

    @GetMapping("/api/login-attempts")
    @PreAuthorize("hasRole('ADMIN')")
    public List<Map<String, Object>> loginAttempts() {
        return loginAttempts.findTop100ByOrderByCreatedAtDesc().stream().map(attempt -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", attempt.getId());
            row.put("email", attempt.getEmail());
            row.put("success", attempt.isSuccess());
            row.put("ipAddress", attempt.getIpAddress());
            row.put("createdAt", attempt.getCreatedAt());
            return row;
        }).toList();
    }

    private Map<String, Object> invitationView(Invitation invitation) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("id", invitation.getId());
        body.put("email", invitation.getEmail());
        body.put("role", invitation.getRole().name());
        body.put("status", invitation.getStatus().name());
        body.put("expiresAt", invitation.getExpiresAt());
        body.put("createdAt", invitation.getCreatedAt());
        return body;
    }

    public record UserUpdateRequest(String role, String status, Boolean enabled, UUID teamId, String displayName) {
    }

    public record InviteRequest(@Email @NotBlank String email, @NotBlank String role, String message) {
    }

    public record OrgRequest(String name, String logoUrl, String contactEmail, Integer idleTimeoutMinutes,
                             Integer minPasswordLength, Integer defaultPassThreshold, Integer defaultBlockThreshold,
                             Boolean aiReviewDefault, Double monthlyAiBudgetUsd) {
    }

    public record TokenRequest(@NotBlank String name, String scope, Boolean orgKey, Integer ttlDays) {
    }
}
