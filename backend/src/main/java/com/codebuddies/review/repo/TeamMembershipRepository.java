package com.codebuddies.review.repo;

import com.codebuddies.review.domain.TeamMembership;
import com.codebuddies.review.domain.UserStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface TeamMembershipRepository extends JpaRepository<TeamMembership, UUID> {

    Optional<TeamMembership> findByUser_IdAndTeam_Id(UUID userId, UUID teamId);

    List<TeamMembership> findByTeam_IdOrderByCreatedAtDesc(UUID teamId);

    List<TeamMembership> findByUser_IdOrderByCreatedAtDesc(UUID userId);

    List<TeamMembership> findByTeam_IdAndStatusOrderByCreatedAtDesc(UUID teamId, UserStatus status);

    List<TeamMembership> findByUser_IdAndStatusOrderByCreatedAtDesc(UUID userId, UserStatus status);

    boolean existsByUser_IdAndTeam_IdAndStatus(UUID userId, UUID teamId, UserStatus status);
}
