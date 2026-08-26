package com.codebuddies.review.api;

import com.codebuddies.review.domain.PullRequest;
import com.codebuddies.review.domain.Review;
import com.codebuddies.review.orchestration.ReviewOrchestrator;
import com.codebuddies.review.repo.FindingRepository;
import com.codebuddies.review.repo.PullRequestRepository;
import com.codebuddies.review.repo.ReviewRepository;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
public class ReviewController {

    private final ReviewRepository reviews;
    private final FindingRepository findings;
    private final PullRequestRepository pullRequests;
    private final ReviewOrchestrator orchestrator;

    public ReviewController(ReviewRepository reviews, FindingRepository findings,
                            PullRequestRepository pullRequests, ReviewOrchestrator orchestrator) {
        this.reviews = reviews;
        this.findings = findings;
        this.pullRequests = pullRequests;
        this.orchestrator = orchestrator;
    }

    @GetMapping("/api/reviews/{id}")
    @Transactional(readOnly = true)
    public Dto.ReviewView get(@PathVariable UUID id) {
        Review review = reviews.findById(id).orElseThrow();
        return Dto.ReviewView.from(review, findings.findByReviewId(id));
    }

    @GetMapping("/api/pull-requests/{id}/reviews")
    @Transactional(readOnly = true)
    public List<Dto.ReviewView> history(@PathVariable UUID id) {
        return reviews.findByPullRequestIdOrderByCreatedAtDesc(id).stream()
                .map(review -> Dto.ReviewView.from(review, findings.findByReviewId(review.getId())))
                .toList();
    }

    @GetMapping("/api/pull-requests")
    @Transactional(readOnly = true)
    public List<Dto.PullRequestView> listPrs(@RequestParam UUID repositoryId) {
        return pullRequests.findByRepositoryIdOrderByUpdatedAtDesc(repositoryId).stream()
                .map(Dto.PullRequestView::from)
                .toList();
    }

    @PostMapping("/api/reviews/{id}/rerun")
    @PreAuthorize("hasAnyRole('ADMIN','TEAM_LEAD')")
    public Dto.ReviewView rerun(@PathVariable UUID id) {
        Review existing = reviews.findById(id).orElseThrow();
        PullRequest pr = existing.getPullRequest();
        Review queued = orchestrator.queue(pr);
        return Dto.ReviewView.from(queued, List.of());
    }
}
