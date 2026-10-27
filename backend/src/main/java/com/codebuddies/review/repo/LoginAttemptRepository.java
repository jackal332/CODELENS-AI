package com.codebuddies.review.repo;

import com.codebuddies.review.domain.LoginAttempt;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface LoginAttemptRepository extends JpaRepository<LoginAttempt, UUID> {
    List<LoginAttempt> findTop50ByEmailIgnoreCaseOrderByCreatedAtDesc(String email);

    List<LoginAttempt> findTop100ByOrderByCreatedAtDesc();
}
