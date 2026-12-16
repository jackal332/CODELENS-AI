package com.codebuddies.review.config;

import com.codebuddies.review.domain.OrganizationSettings;
import com.codebuddies.review.domain.Role;
import com.codebuddies.review.domain.Team;
import com.codebuddies.review.domain.UserAccount;
import com.codebuddies.review.repo.OrganizationSettingsRepository;
import com.codebuddies.review.repo.TeamRepository;
import com.codebuddies.review.repo.UserAccountRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class DataSeeder {

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

    @Bean
    @Order(100)
    // BUG FIX: app.seed.enabled was declared in application.properties but never honoured,
    // so the seeder always ran. Now it can actually be switched off with APP_SEED_ENABLED=false.
    @ConditionalOnProperty(name = "app.seed.enabled", havingValue = "true", matchIfMissing = true)
    ApplicationRunner seedAdmin(UserAccountRepository users, TeamRepository teams,
                                OrganizationSettingsRepository organizations,
                                PasswordEncoder encoder, AppProperties properties) {
        return args -> {
            Team team = teams.findByName("Code Buddies").orElseGet(() -> teams.save(Team.create("Code Buddies")));
            if (organizations.count() == 0) {
                organizations.save(OrganizationSettings.create("CodeBuddies", properties.getSeed().getAdminEmail()));
            }
            String email = properties.getSeed().getAdminEmail();
            if (users.findByEmailIgnoreCase(email).isEmpty()) {
                users.save(UserAccount.create(
                        email,
                        encoder.encode(properties.getSeed().getAdminPassword()),
                        "Platform Admin",
                        Role.ADMIN,
                        team));
                log.info("Seeded admin user {}", email);
            } else {
                // BUG FIX: If the admin row already existed (e.g. created by an earlier run with a
                // different APP_SEED_ADMIN_PASSWORD, or linked to an empty password by an OAuth
                // sign-in before the seed), password login silently failed with "Invalid credentials".
                // Repair the account so seeded credentials always work.
                UserAccount existing = users.findByEmailIgnoreCase(email).orElseThrow();
                if (existing.getPasswordHash() == null || existing.getPasswordHash().isBlank()) {
                    existing.setPasswordHash(encoder.encode(properties.getSeed().getAdminPassword()));
                    log.warn("Admin user {} had no password set - re-applied the seeded password", email);
                }
                if (existing.getStatus() == null) {
                    existing.setStatus(com.codebuddies.review.domain.UserStatus.ACTIVE);
                }
                users.save(existing);
            }
            seedIfMissing(users, encoder, team, "lead@codebuddies.dev", "ChangeMe!Lead1", "Team Lead", Role.TEAM_LEAD);
            seedIfMissing(users, encoder, team, "dev@codebuddies.dev", "ChangeMe!Dev1", "Developer", Role.DEVELOPER);
        };
    }

    private static void seedIfMissing(UserAccountRepository users, PasswordEncoder encoder, Team team,
                                      String email, String password, String name, Role role) {
        if (users.findByEmailIgnoreCase(email).isEmpty()) {
            users.save(UserAccount.create(email, encoder.encode(password), name, role, team));
        } else {
            // Same repair as for the admin: OAuth-created accounts have password_hash = NULL,
            // which made seeded password logins fail for lead/dev accounts too.
            UserAccount existing = users.findByEmailIgnoreCase(email).orElseThrow();
            if (existing.getPasswordHash() == null || existing.getPasswordHash().isBlank()) {
                existing.setPasswordHash(encoder.encode(password));
                log.warn("Seeded user {} had no password set - applied the seeded password", email);
            }
            if (existing.getStatus() == null) {
                existing.setStatus(com.codebuddies.review.domain.UserStatus.ACTIVE);
            }
            users.save(existing);
        }
    }
}
