package com.codebuddies.review.repo;

import com.codebuddies.review.domain.PullRequest;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface PullRequestRepository extends JpaRepository<PullRequest, UUID> {
    Optional<PullRequest> findByRepositoryIdAndNumber(UUID repositoryId, int number);

    List<PullRequest> findByRepositoryIdOrderByUpdatedAtDesc(UUID repositoryId);
}
