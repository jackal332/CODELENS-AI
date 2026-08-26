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
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "findings")
public class Finding {

    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "review_id", nullable = false)
    private Review review;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private FindingCategory category;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private FindingSeverity severity;

    @Column(name = "file_path", nullable = false)
    private String filePath;

    @Column(name = "line_start", nullable = false)
    private int lineStart;

    @Column(name = "line_end", nullable = false)
    private int lineEnd;

    @Column(nullable = false, columnDefinition = "text")
    private String message;

    @Column(name = "suggested_fix", columnDefinition = "text")
    private String suggestedFix;

    private BigDecimal confidence;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private FindingSource source;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false)
    private List<String> sources = new ArrayList<>();

    @Column(name = "rule_id")
    private String ruleId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private FindingStatus status = FindingStatus.OPEN;

    @Column(name = "excluded_from_score", nullable = false)
    private boolean excludedFromScore;

    @Column(name = "github_comment_id")
    private Long githubCommentId;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    public static Finding create(Review review, FindingCategory category, FindingSeverity severity, String filePath,
                                 int lineStart, int lineEnd, String message, String suggestedFix, BigDecimal confidence,
                                 FindingSource source, List<String> sources, String ruleId, boolean excludedFromScore) {
        Finding finding = new Finding();
        finding.id = UUID.randomUUID();
        finding.review = review;
        finding.category = category;
        finding.severity = severity;
        finding.filePath = filePath;
        finding.lineStart = lineStart;
        finding.lineEnd = lineEnd;
        finding.message = message;
        finding.suggestedFix = suggestedFix;
        finding.confidence = confidence;
        finding.source = source;
        finding.sources = sources == null ? new ArrayList<>() : new ArrayList<>(sources);
        finding.ruleId = ruleId;
        finding.excludedFromScore = excludedFromScore;
        finding.status = FindingStatus.OPEN;
        finding.createdAt = Instant.now();
        return finding;
    }

    public void applyFeedback(FeedbackKind kind) {
        this.status = switch (kind) {
            case ACCEPT -> FindingStatus.ACCEPTED;
            case DISMISS -> FindingStatus.DISMISSED;
            case FALSE_POSITIVE -> FindingStatus.FALSE_POSITIVE;
        };
    }

    public void markResolved() {
        this.status = FindingStatus.RESOLVED;
    }

    public boolean countsTowardScore() {
        return !excludedFromScore
                && status == FindingStatus.OPEN;
    }

    public UUID getId() {
        return id;
    }

    public Review getReview() {
        return review;
    }

    public FindingCategory getCategory() {
        return category;
    }

    public FindingSeverity getSeverity() {
        return severity;
    }

    public String getFilePath() {
        return filePath;
    }

    public int getLineStart() {
        return lineStart;
    }

    public int getLineEnd() {
        return lineEnd;
    }

    public String getMessage() {
        return message;
    }

    public String getSuggestedFix() {
        return suggestedFix;
    }

    public BigDecimal getConfidence() {
        return confidence;
    }

    public FindingSource getSource() {
        return source;
    }

    public List<String> getSources() {
        return sources;
    }

    public String getRuleId() {
        return ruleId;
    }

    public FindingStatus getStatus() {
        return status;
    }

    public boolean isExcludedFromScore() {
        return excludedFromScore;
    }

    public Long getGithubCommentId() {
        return githubCommentId;
    }

    public void setGithubCommentId(Long githubCommentId) {
        this.githubCommentId = githubCommentId;
    }
}
