package com.codebuddies.review.repo;

import com.codebuddies.review.domain.WebhookEvent;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface WebhookEventRepository extends JpaRepository<WebhookEvent, UUID> {
    boolean existsByGithubDeliveryId(String githubDeliveryId);

    Optional<WebhookEvent> findByGithubDeliveryId(String githubDeliveryId);

    List<WebhookEvent> findTop20ByRepositoryFullNameIgnoreCaseOrderByReceivedAtDesc(String repositoryFullName);
}
