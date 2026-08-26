package com.codebuddies.review.repo;

import com.codebuddies.review.domain.FeedbackAction;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface FeedbackActionRepository extends JpaRepository<FeedbackAction, UUID> {
}
