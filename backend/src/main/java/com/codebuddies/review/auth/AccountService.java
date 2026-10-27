package com.codebuddies.review.auth;

import com.codebuddies.review.audit.AuditService;
import com.codebuddies.review.config.AppProperties;
import com.codebuddies.review.domain.Invitation;
import com.codebuddies.review.domain.InvitationStatus;
import com.codebuddies.review.domain.OrganizationSettings;
import com.codebuddies.review.domain.PasswordResetToken;
import com.codebuddies.review.domain.Role;
import com.codebuddies.review.domain.Team;
import com.codebuddies.review.domain.UserAccount;
import com.codebuddies.review.email.EmailService;
import com.codebuddies.review.repo.InvitationRepository;
import com.codebuddies.review.repo.OrganizationSettingsRepository;
import com.codebuddies.review.repo.PasswordResetTokenRepository;
import com.codebuddies.review.repo.TeamRepository;
import com.codebuddies.review.repo.UserAccountRepository;
import com.codebuddies.review.security.TokenHasher;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class AccountService {

    private static final Logger log = LoggerFactory.getLogger(AccountService.class);
    private static final String RESET_MESSAGE = "If an account exists for that email, a reset link has been sent.";

    private final UserAccountRepository users;
    private final TeamRepository teams;
    private final InvitationRepository invitations;
    private final PasswordResetTokenRepository resetTokens;
    private final OrganizationSettingsRepository organizations;
    private final PasswordEncoder encoder;
    private final AuthService authService;
    private final AuditService auditService;
    private final EmailService emailService;
    private final AppProperties properties;

    public AccountService(UserAccountRepository users, TeamRepository teams, InvitationRepository invitations,
                          PasswordResetTokenRepository resetTokens, OrganizationSettingsRepository organizations,
                          PasswordEncoder encoder, AuthService authService, AuditService auditService,
                          EmailService emailService, AppProperties properties) {
        this.users = users;
        this.teams = teams;
        this.invitations = invitations;
        this.resetTokens = resetTokens;
        this.organizations = organizations;
        this.encoder = encoder;
        this.authService = authService;
        this.auditService = auditService;
        this.emailService = emailService;
        this.properties = properties;
    }

    @Transactional
    public AuthService.TokenResponse register(String organizationName, String displayName, String email, String password) {
        requirePassword(password);
        if (users.findByEmailIgnoreCase(email).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "An account already exists for that email");
        }
        String teamName = uniqueTeamName(organizationName);
        Team team = teams.save(Team.create(teamName));
        if (organizations.count() == 0) {
            organizations.save(OrganizationSettings.create(organizationName, email));
        }
        // First user is TEAM_LEAD, they can then manage their team
        UserAccount user = users.save(UserAccount.create(email, encoder.encode(password), displayName, Role.TEAM_LEAD, team));
        auditService.record(user.getId(), "USER_REGISTERED", "User", user.getId().toString(),
                Map.of("organization", organizationName));
        return authService.issueTokens(user, UUID.randomUUID());
    }

    @Transactional
    public Map<String, String> forgotPassword(String email) {
        users.findByEmailIgnoreCase(email).ifPresent(user -> {
            String raw = TokenHasher.randomUrlToken(32);
            resetTokens.save(PasswordResetToken.issue(user.getId(), TokenHasher.sha256(raw),
                    Instant.now().plus(30, ChronoUnit.MINUTES)));
            String link = properties.getPublicBaseUrl() + "/reset-password/" + raw;
            emailService.send(user.getEmail(), "Reset your CodeLens AI password", "password-reset",
                    Map.of("resetLink", link, "displayName", user.getDisplayName()));
            log.info("Password reset link for {}: {}", user.getEmail(), link);
        });
        return Map.of("message", RESET_MESSAGE);
    }

    @Transactional
    public Map<String, String> resetPassword(String token, String password) {
        requirePassword(password);
        PasswordResetToken stored = resetTokens.findByTokenHash(TokenHasher.sha256(token))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Reset link is invalid or expired"));
        if (!stored.isUsable()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Reset link is invalid or expired");
        }
        UserAccount user = users.findById(stored.getUserId()).orElseThrow();
        user.setPasswordHash(encoder.encode(password));
        users.save(user);
        stored.markUsed();
        resetTokens.save(stored);
        auditService.record(user.getId(), "PASSWORD_CHANGED", "User", user.getId().toString(), Map.of("via", "reset"));
        return Map.of("message", "Password updated. You can sign in with your new password.");
    }

    @Transactional
    public InvitationCreated createInvitation(UUID actorId, String email, Role role, String message) {
        UserAccount actor = users.findById(actorId).orElseThrow();
        if (users.findByEmailIgnoreCase(email).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A user with that email already exists");
        }
        String raw = TokenHasher.randomUrlToken(24);
        Invitation invitation = invitations.save(Invitation.create(
                email, role, actor.getTeam() == null ? null : actor.getTeam().getId(),
                TokenHasher.sha256(raw), actorId, message, Instant.now().plus(7, ChronoUnit.DAYS)));
        String link = properties.getPublicBaseUrl() + "/accept-invitation/" + raw;
        emailService.send(email, "You're invited to CodeLens AI", "notification",
                Map.of("inviteLink", link, "organization", orgName(), "role", role.name()));
        log.info("Invitation for {} ({})", email, link);
        auditService.record(actorId, "USER_INVITED", "Invitation", invitation.getId().toString(),
                Map.of("email", email, "role", role.name()));
        return new InvitationCreated(invitation, link);
    }

    public Map<String, Object> peekInvitation(String rawToken) {
        Invitation invitation = invitations.findByTokenHash(TokenHasher.sha256(rawToken))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "INVITATION_REVOKED"));
        if (invitation.getStatus() == InvitationStatus.REVOKED) {
            throw new ResponseStatusException(HttpStatus.GONE, "INVITATION_REVOKED");
        }
        if (invitation.getStatus() == InvitationStatus.ACCEPTED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Invitation already used");
        }
        if (!invitation.isPending()) {
            throw new ResponseStatusException(HttpStatus.GONE, "INVITATION_EXPIRED");
        }
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("email", invitation.getEmail());
        body.put("role", invitation.getRole().name());
        body.put("organization", orgName());
        body.put("expiresAt", invitation.getExpiresAt().toString());
        return body;
    }

    @Transactional
    public AuthService.TokenResponse acceptInvitation(String rawToken, String displayName, String password) {
        requirePassword(password);
        Invitation invitation = invitations.findByTokenHash(TokenHasher.sha256(rawToken))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "INVITATION_REVOKED"));
        if (!invitation.isPending()) {
            throw new ResponseStatusException(HttpStatus.GONE, invitation.getStatus().name());
        }
        if (users.findByEmailIgnoreCase(invitation.getEmail()).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "An account already exists for that email");
        }
        Team team = invitation.getTeamId() == null ? null : teams.findById(invitation.getTeamId()).orElse(null);
        UserAccount user = users.save(UserAccount.create(
                invitation.getEmail(), encoder.encode(password),
                displayName == null || displayName.isBlank() ? invitation.getEmail() : displayName,
                invitation.getRole(), team));
        invitation.accept();
        invitations.save(invitation);
        auditService.record(user.getId(), "INVITATION_ACCEPTED", "Invitation", invitation.getId().toString(), Map.of());
        return authService.issueTokens(user, UUID.randomUUID());
    }

    public List<Invitation> listInvitations() {
        return invitations.findAllByOrderByCreatedAtDesc();
    }

    @Transactional
    public InvitationCreated resend(UUID id, UUID actorId) {
        Invitation invitation = invitations.findById(id).orElseThrow();
        String raw = TokenHasher.randomUrlToken(24);
        invitation.rotateToken(TokenHasher.sha256(raw), Instant.now().plus(7, ChronoUnit.DAYS));
        invitations.save(invitation);
        String link = properties.getPublicBaseUrl() + "/accept-invitation/" + raw;
        emailService.send(invitation.getEmail(), "Your CodeLens AI invitation", "notification",
                Map.of("inviteLink", link, "organization", orgName()));
        auditService.record(actorId, "INVITATION_RESENT", "Invitation", id.toString(), Map.of());
        return new InvitationCreated(invitation, link);
    }

    @Transactional
    public void revokeInvitation(UUID id, UUID actorId) {
        Invitation invitation = invitations.findById(id).orElseThrow();
        invitation.revoke();
        invitations.save(invitation);
        auditService.record(actorId, "INVITATION_REVOKED", "Invitation", id.toString(), Map.of());
    }

    private void requirePassword(String password) {
        if (password == null || password.length() < 10) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Password must be at least 10 characters");
        }
    }

    private String uniqueTeamName(String organizationName) {
        String base = organizationName == null || organizationName.isBlank() ? "Workspace" : organizationName.trim();
        String candidate = base;
        int i = 2;
        while (teams.findByName(candidate).isPresent()) {
            candidate = base + " " + i++;
        }
        return candidate;
    }

    public String orgName() {
        return organizations.findAll().stream().findFirst().map(OrganizationSettings::getName).orElse("CodeBuddies");
    }

    public record InvitationCreated(Invitation invitation, String inviteUrl) {
    }
}
