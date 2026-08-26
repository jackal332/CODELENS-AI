package com.codebuddies.review.repo;

import com.codebuddies.review.domain.Review;
import com.codebuddies.review.domain.ReviewStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface ReviewRepository extends JpaRepository<Review, UUID> {
    List<Review> findByPullRequestIdOrderByCreatedAtDesc(UUID pullRequestId);

    List<Review> findByPullRequestIdAndStatusIn(UUID pullRequestId, List<ReviewStatus> statuses);
}
