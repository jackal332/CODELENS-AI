package com.codebuddies.review.repo;

import com.codebuddies.review.domain.Role;
import com.codebuddies.review.domain.UserAccount;
import com.codebuddies.review.domain.UserStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface UserAccountRepository extends JpaRepository<UserAccount, UUID> {
    Optional<UserAccount> findByEmailIgnoreCase(String email);

    Optional<UserAccount> findByGithubProviderId(String githubProviderId);

    List<UserAccount> findByTeam_Id(UUID teamId);

    long countByRoleAndStatus(Role role, UserStatus status);
}
