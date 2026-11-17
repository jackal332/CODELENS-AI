package com.codebuddies.review.api;

import com.codebuddies.review.domain.ConnectedRepository;
import com.codebuddies.review.domain.Finding;
import com.codebuddies.review.domain.PullRequest;
import com.codebuddies.review.domain.Review;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public final class Dto {

    private Dto() {
    }

    public record RepositoryView(
            UUID id,
            String fullName,
            String htmlUrl,
            boolean connected,
            boolean aiReviewEnabled,
            boolean staticAnalysisEnabled,
            int passThreshold,
            int blockThreshold,
            BigDecimal confidenceThreshold,
            String commentSeverityThreshold,
            List<String> excludedPaths,
            Map<String, Object> analysisConfig,
            UUID teamId,
            String teamName
    ) {
        public static RepositoryView from(ConnectedRepository repo) {
            return new RepositoryView(
                    repo.getId(), repo.getFullName(), repo.getHtmlUrl(), repo.isConnected(),
                    repo.isAiReviewEnabled(), repo.isStaticAnalysisEnabled(),
                    repo.getPassThreshold(), repo.getBlockThreshold(), repo.getConfidenceThreshold(),
                    repo.getCommentSeverityThreshold(), repo.getExcludedPaths(), repo.getAnalysisConfig(),
                    repo.getTeam().getId(), repo.getTeam().getName());
        }
    }

    public record ReviewView(
            UUID id,
            UUID pullRequestId,
            String commitSha,
            String status,
            Integer qualityScore,
            String gateResult,
            String staticStatus,
            String aiStatus,
            String coverageNotes,
            boolean partialAi,
            Instant createdAt,
            Instant completedAt,
            List<FindingView> findings
    ) {
        public static ReviewView from(Review review, List<Finding> findings) {
            return new ReviewView(
                    review.getId(),
                    review.getPullRequest().getId(),
                    review.getCommitSha(),
                    review.getStatus().name(),
                    review.getQualityScore(),
                    review.getGateResult() == null ? null : review.getGateResult().name(),
                    review.getStaticStatus(),
                    review.getAiStatus(),
                    review.getCoverageNotes(),
                    review.isPartialAi(),
                    review.getCreatedAt(),
                    review.getCompletedAt(),
                    findings.stream().map(FindingView::from).toList());
        }
    }

    public record FindingView(
            UUID id,
            String category,
            String severity,
            String filePath,
            int lineStart,
            int lineEnd,
            String message,
            String suggestedFix,
            BigDecimal confidence,
            String source,
            List<String> sources,
            String status,
            boolean excludedFromScore
    ) {
        public static FindingView from(Finding finding) {
            return new FindingView(
                    finding.getId(),
                    finding.getCategory().name(),
                    finding.getSeverity().name(),
                    finding.getFilePath(),
                    finding.getLineStart(),
                    finding.getLineEnd(),
                    finding.getMessage(),
                    finding.getSuggestedFix(),
                    finding.getConfidence(),
                    finding.getSource().name(),
                    finding.getSources(),
                    finding.getStatus().name(),
                    finding.isExcludedFromScore());
        }
    }

    public record PullRequestView(
            UUID id,
            UUID repositoryId,
            int number,
            String title,
            String authorLogin,
            String state,
            String headSha,
            String htmlUrl
    ) {
        public static PullRequestView from(PullRequest pr) {
            return new PullRequestView(
                    pr.getId(), pr.getRepository().getId(), pr.getNumber(), pr.getTitle(),
                    pr.getAuthorLogin(), pr.getState().name(), pr.getHeadSha(), pr.getHtmlUrl());
        }
    }

    public record TeamView(
            UUID id,
            String name,
            String description,
            Instant createdAt,
            Integer memberCount,
            Integer repositoryCount,
            Integer totalReviews,
            Double avgQualityScore,
            Integer activeProjects,
            String teamLead
    ) {
    }
}
