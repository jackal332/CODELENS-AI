package com.codebuddies.review.repo;

import com.codebuddies.review.domain.ConnectedRepository;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ConnectedRepositoryRepository extends JpaRepository<ConnectedRepository, UUID> {
    Optional<ConnectedRepository> findByFullNameIgnoreCase(String fullName);

    List<ConnectedRepository> findByTeamIdAndConnectedTrue(UUID teamId);

    List<ConnectedRepository> findByConnectedTrue();

    List<ConnectedRepository> findByTeamId(UUID teamId);
}
