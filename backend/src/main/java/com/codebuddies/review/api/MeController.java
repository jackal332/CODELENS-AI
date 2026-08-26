package com.codebuddies.review.api;

import com.codebuddies.review.repo.UserAccountRepository;
import com.codebuddies.review.security.AuthPrincipal;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
public class MeController {

    private final UserAccountRepository users;

    public MeController(UserAccountRepository users) {
        this.users = users;
    }

    @GetMapping("/api/me")
    public Map<String, Object> me(@AuthenticationPrincipal AuthPrincipal principal) {
        var user = users.findById(principal.userId()).orElseThrow();
        return Map.of(
                "id", user.getId(),
                "email", user.getEmail(),
                "displayName", user.getDisplayName(),
                "role", user.getRole().name(),
                "teamId", user.getTeam() == null ? "" : user.getTeam().getId().toString(),
                "teamName", user.getTeam() == null ? "" : user.getTeam().getName());
    }
}
