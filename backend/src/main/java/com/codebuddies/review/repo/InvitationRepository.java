package com.codebuddies.review.repo;

import com.codebuddies.review.domain.Invitation;
import com.codebuddies.review.domain.InvitationStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface InvitationRepository extends JpaRepository<Invitation, UUID> {
    Optional<Invitation> findByTokenHash(String tokenHash);

    List<Invitation> findByStatusOrderByCreatedAtDesc(InvitationStatus status);

    List<Invitation> findAllByOrderByCreatedAtDesc();
}
