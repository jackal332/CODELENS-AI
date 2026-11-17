package com.codebuddies.review.api;

import com.codebuddies.review.audit.AuditService;
import com.codebuddies.review.auth.AccountService;
import com.codebuddies.review.domain.ApiToken;
import com.codebuddies.review.domain.OrganizationSettings;
import com.codebuddies.review.domain.Role;
import com.codebuddies.review.domain.SecurityEventType;
import com.codebuddies.review.domain.Team;
import com.codebuddies.review.domain.UserAccount;
import com.codebuddies.review.domain.UserStatus;
import com.codebuddies.review.repo.ApiTokenRepository;
import com.codebuddies.review.repo.OrganizationSettingsRepository;
import com.codebuddies.review.repo.TeamRepository;
import com.codebuddies.review.repo.UserAccountRepository;
import com.codebuddies.review.security.SecurityEventService;
import com.codebuddies.review.security.TokenHasher;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class WorkspaceService {

    private final UserAccountRepository users;
    private final TeamRepository teams;
    private final OrganizationSettingsRepository organizations;
    private final ApiTokenRepository apiTokens;
    private final SecurityEventService securityEventService;
    private final PasswordEncoder encoder;
    private final AuditService auditService;
    private final AccountService accountService;

    public WorkspaceService(UserAccountRepository users, TeamRepository teams,
                            OrganizationSettingsRepository organizations, ApiTokenRepository apiTokens,
                            SecurityEventService securityEventService, PasswordEncoder encoder, 
                            AuditService auditService, AccountService accountService) {
        this.users = users;
        this.teams = teams;
        this.organizations = organizations;
        this.apiTokens = apiTokens;
        this.securityEventService = securityEventService;
        this.encoder = encoder;
        this.auditService = auditService;
        this.accountService = accountService;
    }

    public OrganizationSettings organization() {
        return organizations.findAll().stream().findFirst()
                .orElseGet(() -> organizations.save(OrganizationSettings.create(accountService.orgName(), null)));
    }

    @Transactional
    public OrganizationSettings updateOrganization(String name, String logoUrl, String contactEmail,
                                                   Integer idleTimeoutMinutes, Integer minPasswordLength,
                                                   Integer defaultPassThreshold, Integer defaultBlockThreshold,
                                                   Boolean aiReviewDefault, Double monthlyAiBudgetUsd, UUID actorId) {
        OrganizationSettings settings = organization();
        settings.apply(name, logoUrl, contactEmail);
        settings.applyPolicies(idleTimeoutMinutes, minPasswordLength, defaultPassThreshold, defaultBlockThreshold,
                aiReviewDefault, monthlyAiBudgetUsd);
        organizations.save(settings);
        auditService.record(actorId, "ORG_SETTINGS_UPDATED", "Organization", settings.getId().toString(), Map.of());
        return settings;
    }

    public List<Map<String, Object>> listUsers() {
        return users.findAll().stream().map(this::userView).toList();
    }

    public long countUsers() {
        return users.count();
    }

    public long countActiveUsers() {
        Instant sevenDaysAgo = Instant.now().minus(7, ChronoUnit.DAYS);
        return users.findAll().stream()
                .filter(u -> u.getLastActiveAt() != null && u.getLastActiveAt().isAfter(sevenDaysAgo))
                .count();
    }

    public long countDisabledUsers() {
        return users.findAll().stream()
                .filter(u -> u.getStatus() == UserStatus.DISABLED)
                .count();
    }

    public long countPendingInvitations() {
        return accountService.listInvitations().stream()
                .filter(inv -> "PENDING".equals(inv.getStatus().name()))
                .count();
    }

    public long countConnectedRepos() {
        // This will be implemented when repositories are available
        return 0;
    }

    public long countFailedRepos() {
        // This will be implemented when repositories are available
        return 0;
    }

    public long countPrsReviewed() {
        // This will be implemented when reviews are available
        return 0;
    }

    public long countOpenCriticalFindings() {
        // This will be implemented when findings are available
        return 0;
    }

    public long countFailedWebhooks() {
        // This will be implemented when webhooks are available
        return 0;
    }

    public double getAiSpendMonth() {
        // This will be implemented when AI usage tracking is available
        return 0.0;
    }

    public double getAiBudget() {
        return organization().getMonthlyAiBudgetUsd() != null ? organization().getMonthlyAiBudgetUsd() : 100.0;
    }

    public Map<String, Object> userView(UserAccount user) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("id", user.getId());
        body.put("email", user.getEmail());
        body.put("displayName", user.getDisplayName());
        body.put("avatarUrl", user.getAvatarUrl());
        body.put("role", user.getRole().name());
        body.put("status", user.getStatus().name());
        body.put("enabled", user.getStatus() != UserStatus.DISABLED);
        body.put("jobTitle", user.getJobTitle());
        body.put("timezone", user.getTimezone());
        body.put("theme", user.getTheme());
        body.put("defaultLandingPage", user.getDefaultLandingPage());
        body.put("lastActiveAt", user.getLastActiveAt());
        body.put("createdAt", user.getCreatedAt());
        body.put("teamId", user.getTeam() == null ? null : user.getTeam().getId());
        body.put("teamName", user.getTeam() == null ? null : user.getTeam().getName());
        return body;
    }

    @Transactional
    public Map<String, Object> updateUser(UUID id, Role role, UserStatus status, UUID teamId, String displayName,
                                          UUID actorId) {
        UserAccount user = users.findById(id).orElseThrow();
        if (role != null) {
            if (user.getRole() == Role.ADMIN && role != Role.ADMIN && lastActiveAdmin(user.getId())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Cannot demote the last admin");
            }
            user.setRole(role);
        }
        if (status != null) {
            if (status == UserStatus.DISABLED && user.getRole() == Role.ADMIN && lastActiveAdmin(user.getId())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Cannot disable the last admin");
            }
            user.setStatus(status);
        }
        if (displayName != null && !displayName.isBlank()) {
            user.setDisplayName(displayName);
        }
        if (teamId != null) {
            user.setTeam(teams.findById(teamId).orElseThrow());
        }
        users.save(user);
        auditService.record(actorId, "USER_UPDATED", "User", id.toString(), Map.of());
        return userView(user);
    }

    @Transactional
    public Map<String, Object> updateMe(UUID id, String displayName, String jobTitle, String timezone, String theme,
                                        String defaultLandingPage, String avatarUrl) {
        UserAccount user = users.findById(id).orElseThrow();
        if (displayName != null && !displayName.isBlank()) {
            user.setDisplayName(displayName);
        }
        user.setJobTitle(jobTitle);
        user.setTimezone(timezone);
        if (theme != null) {
            user.setTheme(theme);
        }
        user.setDefaultLandingPage(defaultLandingPage);
        if (avatarUrl != null && !avatarUrl.isBlank()) {
            user.setAvatarUrl(avatarUrl);
        }
        users.save(user);
        return userView(user);
    }

    @Transactional
    public void changePassword(UUID id, String currentPassword, String nextPassword) {
        if (nextPassword == null || nextPassword.length() < 10) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Password must be at least 10 characters");
        }
        UserAccount user = users.findById(id).orElseThrow();
        if (user.getPasswordHash() == null || !encoder.matches(currentPassword, user.getPasswordHash())) {
            securityEventService.logEvent(user.getId(), user.getEmail(), 
                SecurityEventType.PASSWORD_CHANGED, false, null, null, "Current password is incorrect");
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Current password is incorrect");
        }
        user.setPasswordHash(encoder.encode(nextPassword));
        users.save(user);
        securityEventService.logEvent(user.getId(), user.getEmail(), 
            SecurityEventType.PASSWORD_CHANGED, true, null, null, null);
        auditService.record(id, "PASSWORD_CHANGED", "User", id.toString(), Map.of("via", "profile"));
    }

    public List<Map<String, Object>> listTokens(UUID userId, boolean orgKeys) {
        List<ApiToken> tokens = orgKeys
                ? apiTokens.findByOrgKeyTrueOrderByCreatedAtDesc()
                : apiTokens.findByUserIdAndRevokedAtIsNullOrderByCreatedAtDesc(userId);
        return tokens.stream().map(this::tokenView).toList();
    }

    @Transactional
    public Map<String, Object> createToken(UUID userId, String name, String scopes, boolean orgKey, Integer ttlDays) {
        if (!orgKey && apiTokens.countByUserIdAndRevokedAtIsNull(userId) >= 10) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "You already have the maximum number of API keys");
        }
        String raw = "cl_" + TokenHasher.randomUrlToken(24);
        Instant expires = ttlDays == null ? null : Instant.now().plus(ttlDays, ChronoUnit.DAYS);
        ApiToken token = apiTokens.save(ApiToken.create(
                orgKey ? null : userId, name, raw.substring(0, Math.min(12, raw.length())),
                TokenHasher.sha256(raw), scopes == null ? "read" : scopes, orgKey, expires));
        
        UserAccount user = users.findById(userId).orElseThrow();
        securityEventService.logEvent(userId, user.getEmail(), 
            SecurityEventType.API_TOKEN_CREATED, true, null, null, "Token: " + name);
        
        auditService.record(userId, "API_TOKEN_CREATED", "ApiToken", token.getId().toString(),
                Map.of("orgKey", orgKey));
        Map<String, Object> body = tokenView(token);
        body.put("token", raw);
        return body;
    }

    @Transactional
    public void revokeToken(UUID tokenId, UUID actorId) {
        ApiToken token = apiTokens.findById(tokenId).orElseThrow();
        token.revoke();
        apiTokens.save(token);
        
        UserAccount user = users.findById(actorId).orElseThrow();
        securityEventService.logEvent(actorId, user.getEmail(), 
            SecurityEventType.API_TOKEN_REVOKED, true, null, null, "Token: " + token.getName());
        
        auditService.record(actorId, "API_TOKEN_REVOKED", "ApiToken", tokenId.toString(), Map.of());
    }

    @Transactional
    public Team createTeam(String name, String description, UUID actorId) {
        if (teams.findByName(name).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A team with that name already exists");
        }
        Team team = Team.create(name);
        team.rename(name, description);
        teams.save(team);
        auditService.record(actorId, "TEAM_CREATED", "Team", team.getId().toString(), Map.of("name", name));
        return team;
    }

    @Transactional
    public Team updateTeam(UUID id, String name, String description, UUID actorId) {
        Team team = teams.findById(id).orElseThrow();
        team.rename(name, description);
        teams.save(team);
        auditService.record(actorId, "TEAM_UPDATED", "Team", id.toString(), Map.of());
        return team;
    }

    public List<Map<String, Object>> teamMembers(UUID teamId) {
        return users.findByTeam_Id(teamId).stream().map(this::userView).toList();
    }

    @Transactional
    public void deleteUser(UUID id, UUID actorId) {
        UserAccount user = users.findById(id).orElseThrow();
        if (user.getRole() == Role.ADMIN && lastActiveAdmin(user.getId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Cannot delete the last admin");
        }
        users.delete(user);
        auditService.record(actorId, "USER_DELETED", "User", id.toString(), Map.of("email", user.getEmail()));
    }

    public void ensureUserInTeam(UUID userId, UUID teamId) {
        UserAccount user = users.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        if (user.getTeam() == null || !user.getTeam().getId().equals(teamId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only manage members in your own team");
        }
    }

    private Map<String, Object> tokenView(ApiToken token) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("id", token.getId());
        body.put("name", token.getName());
        body.put("prefix", token.getTokenPrefix());
        body.put("scopes", token.getScopes());
        body.put("scope", token.getScopes());
        body.put("orgKey", token.isOrgKey());
        body.put("expiresAt", token.getExpiresAt());
        body.put("lastUsedAt", token.getLastUsedAt());
        body.put("revokedAt", token.getRevokedAt());
        body.put("createdAt", token.getCreatedAt());
        return body;
    }

    private boolean lastActiveAdmin(UUID excludeId) {
        return users.findAll().stream()
                .filter(u -> u.getRole() == Role.ADMIN)
                .filter(u -> u.getStatus() != UserStatus.DISABLED)
                .noneMatch(u -> !u.getId().equals(excludeId));
    }

    public Map<String, Object> getConnectedAccounts(UUID userId) {
        UserAccount user = users.findById(userId).orElseThrow();
        Map<String, Object> accounts = new LinkedHashMap<>();
        
        // GitHub account
        Map<String, Object> github = new LinkedHashMap<>();
        if (user.getGithubProviderId() != null && !user.getGithubProviderId().isBlank()) {
            github.put("provider", "github");
            github.put("login", user.getGithubProviderId());
            if (user.getGithubAvatarUrl() != null) {
                github.put("avatarUrl", user.getGithubAvatarUrl());
            }
            github.put("scopes", List.of("user:email", "repo"));
            github.put("tokenStatus", "valid");
            github.put("lastUsedAt", Instant.now());
            accounts.put("github", github);
        }
        
        return accounts;
    }

    @Transactional
    public void unlinkGithub(UUID userId) {
        UserAccount user = users.findById(userId).orElseThrow();
        user.setGithubProviderId(null);
        user.setGithubAccessToken(null);
        user.setGithubAvatarUrl(null);
        users.save(user);
        auditService.record(userId, "GITHUB_UNLINKED", "User", userId.toString(), Map.of());
    }

    public List<Dto.TeamView> getTeamsWithStats() {
        return teams.findAll().stream().map(team -> {
            // Count members in this team
            long memberCount = users.findByTeam_Id(team.getId()).size();
            
            // Find team lead (first TEAM_LEAD or ADMIN in the team)
            String teamLead = users.findByTeam_Id(team.getId()).stream()
                    .filter(u -> u.getRole() == Role.TEAM_LEAD || u.getRole() == Role.ADMIN)
                    .findFirst()
                    .map(UserAccount::getDisplayName)
                    .orElse(null);
            
            // For now, return placeholder values for stats that require repository/review data
            return new Dto.TeamView(
                    team.getId(),
                    team.getName(),
                    team.getDescription(),
                    team.getCreatedAt(),
                    (int) memberCount,
                    0, // repositoryCount - will be calculated when repos are linked to teams
                    0, // totalReviews - will be calculated from review history
                    null, // avgQualityScore - will be calculated from reviews
                    0, // activeProjects - will be calculated from active repos
                    teamLead
            );
        }).toList();
    }
}

