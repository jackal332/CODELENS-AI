package com.codebuddies.review.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "users")
public class UserAccount {

    @Id
    private UUID id;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(name = "password_hash")
    private String passwordHash;

    @Column(name = "display_name", nullable = false)
    private String displayName;

    @Column(name = "avatar_url", columnDefinition = "TEXT")
    private String avatarUrl;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "team_id")
    private Team team;

    @Column(name = "github_provider_id")
    private String githubProviderId;

    @Column(name = "github_access_token", columnDefinition = "TEXT")
    private String githubAccessToken;

    @Column(name = "github_avatar_url")
    private String githubAvatarUrl;

    @Column(name = "failed_login_attempts", nullable = false)
    private int failedLoginAttempts;

    @Column(name = "locked_until")
    private Instant lockedUntil;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private UserStatus status = UserStatus.ACTIVE;

    @Column(name = "job_title")
    private String jobTitle;

    @Column
    private String timezone;

    @Column
    private String theme;

    @Column(name = "default_landing_page")
    private String defaultLandingPage;

    @Column(name = "last_active_at")
    private Instant lastActiveAt;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    public static UserAccount create(String email, String passwordHash, String displayName, Role role, Team team) {
        UserAccount user = new UserAccount();
        user.id = UUID.randomUUID();
        user.email = email.toLowerCase();
        user.passwordHash = passwordHash;
        user.displayName = displayName;
        user.role = role;
        user.team = team;
        user.status = UserStatus.ACTIVE;
        user.failedLoginAttempts = 0;
        user.createdAt = Instant.now();
        user.updatedAt = user.createdAt;
        user.lastActiveAt = user.createdAt;
        return user;
    }

    public boolean isLocked() {
        return lockedUntil != null && Instant.now().isBefore(lockedUntil);
    }

    public boolean isDisabled() {
        return status == UserStatus.DISABLED;
    }

    public void registerFailedLogin() {
        failedLoginAttempts++;
        if (failedLoginAttempts >= 5) {
            lockedUntil = Instant.now().plusSeconds(15 * 60);
        }
        updatedAt = Instant.now();
    }

    public void registerSuccessfulLogin() {
        failedLoginAttempts = 0;
        lockedUntil = null;
        lastActiveAt = Instant.now();
        updatedAt = Instant.now();
    }

    public void setDisplayName(String displayName) {
        this.displayName = displayName;
        this.updatedAt = Instant.now();
    }

    public void setPasswordHash(String passwordHash) {
        this.passwordHash = passwordHash;
        this.updatedAt = Instant.now();
    }

    public void setRole(Role role) {
        this.role = role;
        this.updatedAt = Instant.now();
    }

    public void setStatus(UserStatus status) {
        this.status = status;
        this.updatedAt = Instant.now();
    }

    public void setJobTitle(String jobTitle) {
        this.jobTitle = jobTitle;
        this.updatedAt = Instant.now();
    }

    public void setTimezone(String timezone) {
        this.timezone = timezone;
        this.updatedAt = Instant.now();
    }

    public void setTheme(String theme) {
        this.theme = theme;
        this.updatedAt = Instant.now();
    }

    public void setDefaultLandingPage(String defaultLandingPage) {
        this.defaultLandingPage = defaultLandingPage;
        this.updatedAt = Instant.now();
    }

    public UUID getId() {
        return id;
    }

    public void setEmail(String email) {
        this.email = email == null ? null : email.toLowerCase();
        this.updatedAt = Instant.now();
    }

    public String getEmail() {
        return email;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public String getDisplayName() {
        return displayName;
    }

    public String getAvatarUrl() {
        return avatarUrl;
    }

    public void setAvatarUrl(String avatarUrl) {
        this.avatarUrl = avatarUrl;
    }

    public Role getRole() {
        return role;
    }

    public Team getTeam() {
        return team;
    }

    public void setTeam(Team team) {
        this.team = team;
        this.updatedAt = Instant.now();
    }

    public String getGithubProviderId() {
        return githubProviderId;
    }

    public void setGithubProviderId(String githubProviderId) {
        this.githubProviderId = githubProviderId;
    }

    public String getGithubAccessToken() {
        return githubAccessToken;
    }

    public void setGithubAccessToken(String githubAccessToken) {
        this.githubAccessToken = githubAccessToken;
        this.updatedAt = Instant.now();
    }

    public String getGithubAvatarUrl() {
        return githubAvatarUrl;
    }

    public void setGithubAvatarUrl(String githubAvatarUrl) {
        this.githubAvatarUrl = githubAvatarUrl;
        this.updatedAt = Instant.now();
    }

    public int getFailedLoginAttempts() {
        return failedLoginAttempts;
    }

    public Instant getLockedUntil() {
        return lockedUntil;
    }

    public UserStatus getStatus() {
        return status == null ? UserStatus.ACTIVE : status;
    }

    public String getJobTitle() {
        return jobTitle;
    }

    public String getTimezone() {
        return timezone;
    }

    public String getTheme() {
        return theme;
    }

    public String getDefaultLandingPage() {
        return defaultLandingPage;
    }

    public Instant getLastActiveAt() {
        return lastActiveAt;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
