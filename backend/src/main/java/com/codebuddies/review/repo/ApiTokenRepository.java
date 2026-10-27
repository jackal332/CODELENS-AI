package com.codebuddies.review.repo;

import com.codebuddies.review.domain.ApiToken;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface ApiTokenRepository extends JpaRepository<ApiToken, UUID> {
    List<ApiToken> findByUserIdAndRevokedAtIsNullOrderByCreatedAtDesc(UUID userId);

    List<ApiToken> findByOrgKeyTrueOrderByCreatedAtDesc();

    long countByUserIdAndRevokedAtIsNull(UUID userId);
}
