package com.codebuddies.review.orchestration;

import com.codebuddies.review.ai.AiReviewClient;
import com.codebuddies.review.analysis.StaticAnalysisService;
import com.codebuddies.review.config.AppProperties;
import com.codebuddies.review.domain.ConnectedRepository;
import com.codebuddies.review.domain.Finding;
import com.codebuddies.review.domain.PullRequest;
import com.codebuddies.review.domain.Review;
import com.codebuddies.review.domain.ReviewStatus;
import com.codebuddies.review.github.CommentPoster;
import com.codebuddies.review.github.GithubClient;
import com.codebuddies.review.repo.FindingRepository;
import com.codebuddies.review.repo.ReviewRepository;
import com.codebuddies.review.security.AesGcmEncryptor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.Executor;
import java.util.concurrent.TimeUnit;

@Service
public class ReviewOrchestrator {

    private static final Logger log = LoggerFactory.getLogger(ReviewOrchestrator.class);

    private final ReviewRepository reviews;
    private final FindingRepository findings;
    private final GithubClient githubClient;
    private final AesGcmEncryptor encryptor;
    private final StaticAnalysisService staticAnalysis;
    private final AiReviewClient aiReviewClient;
    private final SecretRedactor redactor;
    private final DiffIndex diffIndex;
    private final AiFindingValidator aiValidator;
    private final FindingMerger merger;
    private final QualityGateCalculator gateCalculator;
    private final CommentPoster commentPoster;
    private final AppProperties properties;
    private final Executor webhookExecutor;
    private final TransactionTemplate tx;

    public ReviewOrchestrator(ReviewRepository reviews, FindingRepository findings, GithubClient githubClient,
                              AesGcmEncryptor encryptor, StaticAnalysisService staticAnalysis,
                              AiReviewClient aiReviewClient, SecretRedactor redactor, DiffIndex diffIndex,
                              AiFindingValidator aiValidator, FindingMerger merger,
                              QualityGateCalculator gateCalculator, CommentPoster commentPoster,
                              AppProperties properties, @Qualifier("webhookExecutor") Executor webhookExecutor,
                              PlatformTransactionManager transactionManager) {
        this.reviews = reviews;
        this.findings = findings;
        this.githubClient = githubClient;
        this.encryptor = encryptor;
        this.staticAnalysis = staticAnalysis;
        this.aiReviewClient = aiReviewClient;
        this.redactor = redactor;
        this.diffIndex = diffIndex;
        this.aiValidator = aiValidator;
        this.merger = merger;
        this.gateCalculator = gateCalculator;
        this.commentPoster = commentPoster;
        this.properties = properties;
        this.webhookExecutor = webhookExecutor;
        this.tx = new TransactionTemplate(transactionManager);
    }

    @Transactional
    public Review queue(PullRequest pullRequest) {
        reviews.findByPullRequestIdAndStatusIn(pullRequest.getId(),
                        List.of(ReviewStatus.QUEUED, ReviewStatus.RUNNING))
                .forEach(Review::cancel);
        Review review = reviews.save(Review.queued(pullRequest, pullRequest.getHeadSha()));
        UUID id = review.getId();
        CompletableFuture.runAsync(() -> run(id), webhookExecutor);
        return review;
    }

    public void run(UUID reviewId) {
        tx.executeWithoutResult(status -> doRun(reviewId));
    }

    private void doRun(UUID reviewId) {
        Review review = reviews.findById(reviewId).orElseThrow();
        if (review.getStatus() == ReviewStatus.CANCELLED) {
            return;
        }
        review.start();
        reviews.save(review);
        PullRequest pr = review.getPullRequest();
        ConnectedRepository repo = pr.getRepository();
        try {
            Map<String, String> diffs = fetchDiffsWithRetry(repo, pr);
            Map<String, DiffIndex.FileLines> index = diffIndex.index(diffs);
            Map<String, String> redacted = redactor.redactFiles(diffs);

            CompletableFuture<List<CandidateFinding>> staticJob = CompletableFuture.supplyAsync(() -> {
                if (!repo.isStaticAnalysisEnabled()) {
                    return List.of();
                }
                return staticAnalysis.analyze(redacted, repo.getExcludedPaths());
            }, webhookExecutor);

            CompletableFuture<List<CandidateFinding>> aiJob = CompletableFuture.supplyAsync(() -> {
                if (!repo.isAiReviewEnabled() || aiReviewClient.isOpen()) {
                    return List.of();
                }
                return callAi(pr, review, redacted, index);
            }, webhookExecutor);

            List<CandidateFinding> staticFindings = List.of();
            String staticStatus = "SKIPPED";
            try {
                staticFindings = staticJob.get(60, TimeUnit.SECONDS);
                staticStatus = "OK";
            } catch (Exception e) {
                log.warn("Static analysis failed: {}", e.getMessage());
                staticStatus = "FAILED";
            }

            List<CandidateFinding> aiFindings = List.of();
            String aiStatus = "SKIPPED";
            boolean partialAi = false;
            try {
                aiFindings = aiJob.get(properties.getAi().getTimeout().toSeconds() + 5, TimeUnit.SECONDS);
                if (aiReviewClient.isOpen() && repo.isAiReviewEnabled()) {
                    aiStatus = "CIRCUIT_OPEN";
                } else {
                    aiStatus = repo.isAiReviewEnabled() ? "OK" : "DISABLED";
                }
                int eligible = (int) redacted.keySet().stream().filter(p -> !redactor.looksGenerated(p)).count();
                partialAi = repo.isAiReviewEnabled() && "OK".equals(aiStatus)
                        && eligible > properties.getReview().getMaxAiFiles();
            } catch (Exception e) {
                log.warn("AI review failed: {}", e.getMessage());
                aiStatus = "FAILED";
            }

            List<CandidateFinding> combined = new ArrayList<>();
            combined.addAll(staticFindings);
            combined.addAll(aiFindings);
            List<CandidateFinding> merged = merger.merge(combined);

            double confidence = repo.getConfidenceThreshold().doubleValue();
            QualityGateCalculator.Result result = gateCalculator.calculate(
                    merged.stream().filter(f -> !gateCalculator.excludedFromScore(f, confidence)).toList(),
                    confidence, repo.getPassThreshold(), repo.getBlockThreshold());

            String notes = buildNotes(staticStatus, aiStatus, partialAi);
            review.complete(result.score(), result.gate(), staticStatus, aiStatus, notes, partialAi);
            reviews.save(review);

            for (CandidateFinding candidate : merged) {
                boolean excluded = gateCalculator.excludedFromScore(candidate, confidence);
                findings.save(Finding.create(
                        review, candidate.category(), candidate.severity(), candidate.filePath(),
                        candidate.lineStart(), candidate.lineEnd(), candidate.message(), candidate.suggestedFix(),
                        candidate.confidence(), candidate.source(), candidate.toolSources(), candidate.ruleId(),
                        excluded));
            }
            commentPoster.post(review.getId());
        } catch (Exception e) {
            log.error("Review {} failed", reviewId, e);
            review.fail(e.getMessage());
            reviews.save(review);
        }
    }

    private List<CandidateFinding> callAi(PullRequest pr, Review review, Map<String, String> redacted,
                                          Map<String, DiffIndex.FileLines> index) {
        List<Map.Entry<String, String>> ranked = redacted.entrySet().stream()
                .filter(e -> !redactor.looksGenerated(e.getKey()))
                .sorted(Comparator.comparingInt((Map.Entry<String, String> e) ->
                        index.getOrDefault(e.getKey(), new DiffIndex.FileLines(java.util.Set.of(), 0)).addedLineCount()).reversed())
                .toList();

        int files = 0;
        int lines = 0;
        List<Map<String, String>> batch = new ArrayList<>();
        for (Map.Entry<String, String> entry : ranked) {
            int added = index.getOrDefault(entry.getKey(), new DiffIndex.FileLines(java.util.Set.of(), 0)).addedLineCount();
            if (files >= properties.getReview().getMaxAiFiles()
                    || lines + added > properties.getReview().getMaxAiLines()) {
                break;
            }
            files++;
            lines += added;
            batch.add(Map.of(
                    "path", entry.getKey(),
                    "diff", entry.getValue(),
                    "language", languageOf(entry.getKey())));
        }
        List<CandidateFinding> raw = aiReviewClient.review(
                pr.getId().toString(), review.getCommitSha(), batch, pr.getTitle(), pr.getDescription());
        return aiValidator.keepValid(raw, index);
    }

    private Map<String, String> fetchDiffsWithRetry(ConnectedRepository repo, PullRequest pr) {
        String token = repo.getAccessTokenEncrypted() == null ? "" : encryptor.decrypt(repo.getAccessTokenEncrypted());
        Exception last = null;
        for (int attempt = 1; attempt <= 3; attempt++) {
            try {
                return githubClient.fetchPullRequestDiffs(repo.getFullName(), pr.getNumber(), token);
            } catch (Exception e) {
                last = e;
                try {
                    Thread.sleep(200L * attempt);
                } catch (InterruptedException ie) {
                    Thread.currentThread().interrupt();
                    throw new IllegalStateException(ie);
                }
            }
        }
        throw new IllegalStateException("GitHub diff retrieval failed", last);
    }

    private String buildNotes(String staticStatus, String aiStatus, boolean partialAi) {
        List<String> notes = new ArrayList<>();
        if ("FAILED".equals(staticStatus)) {
            notes.add("Static analysis failed; gate uses remaining coverage.");
        }
        if ("FAILED".equals(aiStatus)) {
            notes.add("AI review unavailable; static-analysis-only.");
        }
        if (partialAi) {
            notes.add("AI review was partial due to large-PR limits.");
        }
        return String.join(" ", notes);
    }

    private String languageOf(String path) {
        if (path.endsWith(".java")) {
            return "java";
        }
        if (path.endsWith(".ts") || path.endsWith(".tsx")) {
            return "typescript";
        }
        if (path.endsWith(".js") || path.endsWith(".jsx")) {
            return "javascript";
        }
        return "unknown";
    }
}
