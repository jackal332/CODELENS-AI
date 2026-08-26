package com.codebuddies.review.api;

import com.codebuddies.review.audit.AuditService;
import com.codebuddies.review.domain.Team;
import com.codebuddies.review.domain.UserAccount;
import com.codebuddies.review.repo.TeamRepository;
import com.codebuddies.review.repo.UserAccountRepository;
import com.codebuddies.review.security.AuthPrincipal;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/teams")
@Validated
public class TeamController {

    private final TeamRepository teams;
    private final UserAccountRepository users;
    private final AuditService auditService;

    public TeamController(TeamRepository teams, UserAccountRepository users, AuditService auditService) {
        this.teams = teams;
        this.users = users;
        this.auditService = auditService;
    }

    @GetMapping
    public List<Team> list() {
        return teams.findAll();
    }

    @PostMapping("/{id}/members")
    @PreAuthorize("hasAnyRole('ADMIN','TEAM_LEAD')")
    public Map<String, Object> addMember(@PathVariable UUID id, @RequestBody AddMemberRequest request,
                                         @AuthenticationPrincipal AuthPrincipal principal) {
        Team team = teams.findById(id).orElseThrow();
        UserAccount user = users.findByEmailIgnoreCase(request.email()).orElseThrow();
        user.setTeam(team);
        users.save(user);
        auditService.record(principal.userId(), "TEAM_ADD_MEMBER", "Team", id.toString(),
                Map.of("email", user.getEmail()));
        return Map.of("userId", user.getId(), "teamId", team.getId(), "email", user.getEmail());
    }

    public record AddMemberRequest(@Email @NotBlank String email) {
    }
}
