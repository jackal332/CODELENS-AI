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
@Table(name = "reviews")
public class Review {

    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "pull_request_id", nullable = false)
    private PullRequest pullRequest;

    @Column(name = "commit_sha", nullable = false)
    private String commitSha;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ReviewStatus status;

    @Column(name = "quality_score")
    private Integer qualityScore;

    @Enumerated(EnumType.STRING)
    @Column(name = "gate_result")
    private GateResult gateResult;

    @Column(name = "static_status")
    private String staticStatus;

    @Column(name = "ai_status")
    private String aiStatus;

    @Column(name = "coverage_notes")
    private String coverageNotes;

    @Column(name = "partial_ai", nullable = false)
    private boolean partialAi;

    @Column(name = "error_message")
    private String errorMessage;

    @Column(name = "github_summary_comment_id")
    private Long githubSummaryCommentId;

    @Column(name = "github_check_run_id")
    private Long githubCheckRunId;

    @Column(name = "started_at")
    private Instant startedAt;

    @Column(name = "completed_at")
    private Instant completedAt;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    public static Review queued(PullRequest pullRequest, String commitSha) {
        Review review = new Review();
        review.id = UUID.randomUUID();
        review.pullRequest = pullRequest;
        review.commitSha = commitSha;
        review.status = ReviewStatus.QUEUED;
        review.createdAt = Instant.now();
        return review;
    }

    public void start() {
        this.status = ReviewStatus.RUNNING;
        this.startedAt = Instant.now();
    }

    public void complete(int score, GateResult gate, String staticStatus, String aiStatus, String notes, boolean partialAi) {
        this.status = ReviewStatus.COMPLETED;
        applyScore(score, gate);
        this.staticStatus = staticStatus;
        this.aiStatus = aiStatus;
        this.coverageNotes = notes;
        this.partialAi = partialAi;
        this.completedAt = Instant.now();
    }

    public void applyScore(int score, GateResult gate) {
        this.qualityScore = score;
        this.gateResult = gate;
    }

    public void fail(String message) {
        this.status = ReviewStatus.FAILED;
        this.errorMessage = message;
        this.completedAt = Instant.now();
    }

    public void cancel() {
        this.status = ReviewStatus.CANCELLED;
        this.completedAt = Instant.now();
    }

    public UUID getId() {
        return id;
    }

    public PullRequest getPullRequest() {
        return pullRequest;
    }

    public String getCommitSha() {
        return commitSha;
    }

    public ReviewStatus getStatus() {
        return status;
    }

    public Integer getQualityScore() {
        return qualityScore;
    }

    public GateResult getGateResult() {
        return gateResult;
    }

    public String getStaticStatus() {
        return staticStatus;
    }

    public String getAiStatus() {
        return aiStatus;
    }

    public String getCoverageNotes() {
        return coverageNotes;
    }

    public boolean isPartialAi() {
        return partialAi;
    }

    public String getErrorMessage() {
        return errorMessage;
    }

    public Instant getStartedAt() {
        return startedAt;
    }

    public Instant getCompletedAt() {
        return completedAt;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setGithubSummaryCommentId(Long githubSummaryCommentId) {
        this.githubSummaryCommentId = githubSummaryCommentId;
    }

    public Long getGithubSummaryCommentId() {
        return githubSummaryCommentId;
    }
}
