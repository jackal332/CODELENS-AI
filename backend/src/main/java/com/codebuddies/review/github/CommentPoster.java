package com.codebuddies.review.github;

import com.codebuddies.review.domain.Finding;
import com.codebuddies.review.domain.FindingSeverity;
import com.codebuddies.review.domain.PullRequest;
import com.codebuddies.review.domain.Review;
import com.codebuddies.review.repo.FindingRepository;
import com.codebuddies.review.repo.ReviewRepository;
import com.codebuddies.review.security.AesGcmEncryptor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Locale;

@Service
public class CommentPoster {

    public static final String MARKER = "<!-- ai-code-review-platform -->";

    private final ReviewRepository reviews;
    private final FindingRepository findings;
    private final GithubClient githubClient;
    private final AesGcmEncryptor encryptor;

    public CommentPoster(ReviewRepository reviews, FindingRepository findings, GithubClient githubClient,
                         AesGcmEncryptor encryptor) {
        this.reviews = reviews;
        this.findings = findings;
        this.githubClient = githubClient;
        this.encryptor = encryptor;
    }

    public void post(java.util.UUID reviewId) {
        Review review = reviews.findById(reviewId).orElseThrow();
        PullRequest pr = review.getPullRequest();
        String token = pr.getRepository().getAccessTokenEncrypted() == null
                ? ""
                : encryptor.decrypt(pr.getRepository().getAccessTokenEncrypted());
        if (token.isBlank()) {
            return;
        }
        String body = MARKER + "\n"
                + "## AI Code Review\n"
                + "- Score: **" + review.getQualityScore() + "**\n"
                + "- Gate: **" + review.getGateResult() + "**\n"
                + (review.getCoverageNotes() == null || review.getCoverageNotes().isBlank()
                ? "" : "- Notes: " + review.getCoverageNotes() + "\n");
        githubClient.postOrUpdateSummaryComment(
                pr.getRepository().getFullName(), pr.getNumber(), token, review.getGithubSummaryCommentId(), body);

        FindingSeverity min = FindingSeverity.valueOf(pr.getRepository().getCommentSeverityThreshold());
        List<Finding> open = findings.findByReviewId(review.getId());
        for (Finding finding : open) {
            if (finding.getSeverity().rank() < min.rank()) {
                continue;
            }
            githubClient.postInlineComment(
                    pr.getRepository().getFullName(),
                    pr.getNumber(),
                    review.getCommitSha(),
                    token,
                    finding.getFilePath(),
                    finding.getLineStart(),
                    String.format(Locale.ROOT, "**%s / %s** — %s",
                            finding.getSeverity(), finding.getCategory(), finding.getMessage()));
        }

        String ghState = switch (review.getGateResult()) {
            case PASS -> "success";
            case WARN -> "success";
            case BLOCK -> "failure";
            case null -> "error";
        };
        githubClient.setCommitStatus(
                pr.getRepository().getFullName(),
                review.getCommitSha(),
                token,
                ghState,
                "Quality gate " + review.getGateResult() + " (score " + review.getQualityScore() + ")");
    }
}
