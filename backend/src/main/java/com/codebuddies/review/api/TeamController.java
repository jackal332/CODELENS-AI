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
import org.springframework.web.bind.annotation.PutMapping;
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
    private final WorkspaceService workspace;

    public TeamController(TeamRepository teams, UserAccountRepository users, AuditService auditService,
                          WorkspaceService workspace) {
        this.teams = teams;
        this.users = users;
        this.auditService = auditService;
        this.workspace = workspace;
    }

    @GetMapping
    public List<Dto.TeamView> list() {
        return workspace.getTeamsWithStats();
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public Team create(@RequestBody TeamRequest request, @AuthenticationPrincipal AuthPrincipal principal) {
        return workspace.createTeam(request.name(), request.description(), principal.userId());
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','TEAM_LEAD')")
    public Team update(@PathVariable UUID id, @RequestBody TeamRequest request,
                       @AuthenticationPrincipal AuthPrincipal principal) {
        return workspace.updateTeam(id, request.name(), request.description(), principal.userId());
    }

    @GetMapping("/{id}/members")
    @PreAuthorize("hasAnyRole('ADMIN','TEAM_LEAD')")
    public List<Map<String, Object>> members(@PathVariable UUID id, @AuthenticationPrincipal AuthPrincipal principal) {
        // Team leads can only view their own team's members
        if (!principal.isAdmin()) {
            if (principal.teamId() == null || !principal.teamId().equals(id)) {
                throw new org.springframework.security.access.AccessDeniedException("You can only view your own team members");
            }
        }
        return workspace.teamMembers(id);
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

    public record TeamRequest(@NotBlank String name, String description) {
    }
}
