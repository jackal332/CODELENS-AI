package com.codebuddies.review.repo;

import com.codebuddies.review.domain.UserAccount;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface UserAccountRepository extends JpaRepository<UserAccount, UUID> {
    Optional<UserAccount> findByEmailIgnoreCase(String email);

    Optional<UserAccount> findByGithubProviderId(String githubProviderId);
}
