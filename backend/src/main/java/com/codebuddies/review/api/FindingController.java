package com.codebuddies.review.api;

import com.codebuddies.review.audit.AuditService;
import com.codebuddies.review.domain.FeedbackAction;
import com.codebuddies.review.domain.FeedbackKind;
import com.codebuddies.review.domain.Finding;
import com.codebuddies.review.domain.Review;
import com.codebuddies.review.orchestration.QualityGateCalculator;
import com.codebuddies.review.repo.FeedbackActionRepository;
import com.codebuddies.review.repo.FindingRepository;
import com.codebuddies.review.repo.ReviewRepository;
import com.codebuddies.review.security.AuthPrincipal;
import jakarta.validation.constraints.NotNull;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;
import java.util.UUID;

@RestController
@Validated
public class FindingController {

    private final FindingRepository findings;
    private final FeedbackActionRepository feedback;
    private final ReviewRepository reviews;
    private final QualityGateCalculator gateCalculator;
    private final AuditService auditService;

    public FindingController(FindingRepository findings, FeedbackActionRepository feedback,
                             ReviewRepository reviews, QualityGateCalculator gateCalculator,
                             AuditService auditService) {
        this.findings = findings;
        this.feedback = feedback;
        this.reviews = reviews;
        this.gateCalculator = gateCalculator;
        this.auditService = auditService;
    }

    @GetMapping("/api/findings")
    public Page<Dto.FindingView> list(@RequestParam(required = false) UUID reviewId,
                                      @RequestParam(required = false) String category,
                                      @RequestParam(required = false) String severity,
                                      Pageable pageable) {
        Specification<Finding> spec = Specification.where(null);
        if (reviewId != null) {
            spec = spec.and((root, q, cb) -> cb.equal(root.get("review").get("id"), reviewId));
        }
        if (category != null) {
            spec = spec.and((root, q, cb) -> cb.equal(root.get("category"),
                    com.codebuddies.review.domain.FindingCategory.valueOf(category.toUpperCase())));
        }
        if (severity != null) {
            spec = spec.and((root, q, cb) -> cb.equal(root.get("severity"),
                    com.codebuddies.review.domain.FindingSeverity.valueOf(severity.toUpperCase())));
        }
        return findings.findAll(spec, pageable).map(Dto.FindingView::from);
    }

    @PostMapping("/api/findings/{id}/feedback")
    @Transactional
    public Dto.FindingView feedback(@PathVariable UUID id, @RequestBody FeedbackRequest request,
                                    @AuthenticationPrincipal AuthPrincipal principal) {
        Finding finding = findings.findById(id).orElseThrow();
        finding.applyFeedback(request.action());
        findings.save(finding);
        feedback.save(FeedbackAction.record(id, principal.userId(), request.action()));
        Review review = finding.getReview();
        QualityGateCalculator.Result result = gateCalculator.fromPersisted(
                findings.findByReviewId(review.getId()),
                review.getPullRequest().getRepository().getPassThreshold(),
                review.getPullRequest().getRepository().getBlockThreshold());
        review.applyScore(result.score(), result.gate());
        reviews.save(review);
        auditService.record(principal.userId(), "FINDING_FEEDBACK", "Finding", id.toString(),
                Map.of("action", request.action().name()));
        return Dto.FindingView.from(finding);
    }

    public record FeedbackRequest(@NotNull FeedbackKind action) {
    }
}
