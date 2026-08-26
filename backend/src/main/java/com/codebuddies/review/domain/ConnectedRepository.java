package com.codebuddies.review.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Entity
@Table(name = "repositories")
public class ConnectedRepository {

    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "team_id", nullable = false)
    private Team team;

    @Column(name = "github_repo_id")
    private Long githubRepoId;

    @Column(name = "full_name", nullable = false, unique = true)
    private String fullName;

    @Column(name = "html_url")
    private String htmlUrl;

    @Column(name = "webhook_secret_encrypted")
    private String webhookSecretEncrypted;

    @Column(name = "access_token_encrypted")
    private String accessTokenEncrypted;

    @Column(name = "refresh_token_encrypted")
    private String refreshTokenEncrypted;

    @Column(nullable = false)
    private boolean connected = true;

    @Column(name = "ai_review_enabled", nullable = false)
    private boolean aiReviewEnabled = true;

    @Column(name = "static_analysis_enabled", nullable = false)
    private boolean staticAnalysisEnabled = true;

    @Column(name = "pass_threshold", nullable = false)
    private int passThreshold = 80;

    @Column(name = "block_threshold", nullable = false)
    private int blockThreshold = 50;

    @Column(name = "confidence_threshold", nullable = false)
    private BigDecimal confidenceThreshold = new BigDecimal("0.60");

    @Column(name = "comment_severity_threshold", nullable = false)
    private String commentSeverityThreshold = "MEDIUM";

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "excluded_paths", nullable = false)
    private List<String> excludedPaths = new ArrayList<>();

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "analysis_config", nullable = false)
    private Map<String, Object> analysisConfig = Map.of();

    @Column(name = "disconnected_at")
    private Instant disconnectedAt;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    public static ConnectedRepository connect(Team team, String fullName, String htmlUrl, Long githubRepoId) {
        ConnectedRepository repo = new ConnectedRepository();
        repo.id = UUID.randomUUID();
        repo.team = team;
        repo.fullName = fullName;
        repo.htmlUrl = htmlUrl;
        repo.githubRepoId = githubRepoId;
        repo.createdAt = Instant.now();
        repo.updatedAt = repo.createdAt;
        return repo;
    }

    public void disconnect() {
        this.connected = false;
        this.disconnectedAt = Instant.now();
        this.accessTokenEncrypted = null;
        this.refreshTokenEncrypted = null;
        this.updatedAt = Instant.now();
    }

    public void applyConfig(Integer passThreshold, Integer blockThreshold, BigDecimal confidenceThreshold,
                            Boolean aiReviewEnabled, Boolean staticAnalysisEnabled, List<String> excludedPaths,
                            Map<String, Object> analysisConfig, String commentSeverityThreshold) {
        if (passThreshold != null) {
            this.passThreshold = passThreshold;
        }
        if (blockThreshold != null) {
            this.blockThreshold = blockThreshold;
        }
        if (confidenceThreshold != null) {
            this.confidenceThreshold = confidenceThreshold;
        }
        if (aiReviewEnabled != null) {
            this.aiReviewEnabled = aiReviewEnabled;
        }
        if (staticAnalysisEnabled != null) {
            this.staticAnalysisEnabled = staticAnalysisEnabled;
        }
        if (excludedPaths != null) {
            this.excludedPaths = excludedPaths;
        }
        if (analysisConfig != null) {
            this.analysisConfig = analysisConfig;
        }
        if (commentSeverityThreshold != null) {
            this.commentSeverityThreshold = commentSeverityThreshold;
        }
        this.updatedAt = Instant.now();
    }

    public UUID getId() {
        return id;
    }

    public Team getTeam() {
        return team;
    }

    public String getFullName() {
        return fullName;
    }

    public String getHtmlUrl() {
        return htmlUrl;
    }

    public String getWebhookSecretEncrypted() {
        return webhookSecretEncrypted;
    }

    public void setWebhookSecretEncrypted(String webhookSecretEncrypted) {
        this.webhookSecretEncrypted = webhookSecretEncrypted;
    }

    public String getAccessTokenEncrypted() {
        return accessTokenEncrypted;
    }

    public void setAccessTokenEncrypted(String accessTokenEncrypted) {
        this.accessTokenEncrypted = accessTokenEncrypted;
    }

    public String getRefreshTokenEncrypted() {
        return refreshTokenEncrypted;
    }

    public void setRefreshTokenEncrypted(String refreshTokenEncrypted) {
        this.refreshTokenEncrypted = refreshTokenEncrypted;
    }

    public boolean isConnected() {
        return connected;
    }

    public boolean isAiReviewEnabled() {
        return aiReviewEnabled;
    }

    public boolean isStaticAnalysisEnabled() {
        return staticAnalysisEnabled;
    }

    public int getPassThreshold() {
        return passThreshold;
    }

    public int getBlockThreshold() {
        return blockThreshold;
    }

    public BigDecimal getConfidenceThreshold() {
        return confidenceThreshold;
    }

    public String getCommentSeverityThreshold() {
        return commentSeverityThreshold;
    }

    public List<String> getExcludedPaths() {
        return excludedPaths;
    }

    public Map<String, Object> getAnalysisConfig() {
        return analysisConfig;
    }
}
