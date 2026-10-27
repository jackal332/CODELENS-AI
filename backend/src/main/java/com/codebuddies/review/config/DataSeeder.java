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
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class DataSeeder {

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

    @Bean
    @Order(100)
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
            }
            seedIfMissing(users, encoder, team, "lead@codebuddies.dev", "ChangeMe!Lead1", "Team Lead", Role.TEAM_LEAD);
            seedIfMissing(users, encoder, team, "dev@codebuddies.dev", "ChangeMe!Dev1", "Developer", Role.DEVELOPER);
        };
    }

    private static void seedIfMissing(UserAccountRepository users, PasswordEncoder encoder, Team team,
                                      String email, String password, String name, Role role) {
        if (users.findByEmailIgnoreCase(email).isEmpty()) {
            users.save(UserAccount.create(email, encoder.encode(password), name, role, team));
        }
    }
}
