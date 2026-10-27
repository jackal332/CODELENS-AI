package com.codebuddies.review.api;

import com.codebuddies.review.audit.AuditService;
import com.codebuddies.review.domain.ConnectedRepository;
import com.codebuddies.review.domain.Role;
import com.codebuddies.review.domain.Team;
import com.codebuddies.review.domain.WebhookEvent;
import com.codebuddies.review.repo.ConnectedRepositoryRepository;
import com.codebuddies.review.repo.TeamRepository;
import com.codebuddies.review.repo.WebhookEventRepository;
import com.codebuddies.review.security.AesGcmEncryptor;
import com.codebuddies.review.security.AuthPrincipal;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/repositories")
@Validated
public class RepositoryController {

    private final ConnectedRepositoryRepository repositories;
    private final TeamRepository teams;
    private final AesGcmEncryptor encryptor;
    private final AuditService auditService;
    private final WebhookEventRepository webhookEvents;
    private final SecureRandom random = new SecureRandom();

    public RepositoryController(ConnectedRepositoryRepository repositories, TeamRepository teams,
                                AesGcmEncryptor encryptor, AuditService auditService,
                                WebhookEventRepository webhookEvents) {
        this.repositories = repositories;
        this.teams = teams;
        this.encryptor = encryptor;
        this.auditService = auditService;
        this.webhookEvents = webhookEvents;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public List<Dto.RepositoryView> list(@AuthenticationPrincipal AuthPrincipal principal) {
        List<ConnectedRepository> repos = principal.role() == Role.ADMIN
                ? repositories.findByConnectedTrue()
                : repositories.findByTeamIdAndConnectedTrue(principal.teamId());
        return repos.stream().map(Dto.RepositoryView::from).toList();
    }

    @GetMapping("/{id}")
    @Transactional(readOnly = true)
    public Dto.RepositoryView get(@PathVariable UUID id) {
        return Dto.RepositoryView.from(repositories.findById(id).orElseThrow());
    }

    @GetMapping("/{id}/webhooks")
    @Transactional(readOnly = true)
    public List<Map<String, Object>> webhooks(@PathVariable UUID id) {
        ConnectedRepository repo = repositories.findById(id).orElseThrow();
        return webhookEvents.findTop20ByRepositoryFullNameIgnoreCaseOrderByReceivedAtDesc(repo.getFullName())
                .stream()
                .map(this::webhookView)
                .toList();
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','TEAM_LEAD')")
    public Map<String, Object> connect(@RequestBody ConnectRequest request,
                                       @AuthenticationPrincipal AuthPrincipal principal) {
        Team team = resolveTeam(request.teamId(), principal);
        repositories.findByFullNameIgnoreCase(request.fullName()).ifPresent(existing -> {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Repository already connected");
        });
        ConnectedRepository repo = ConnectedRepository.connect(team, request.fullName(), request.htmlUrl(),
                request.githubRepoId());
        String webhookSecret = randomSecret();
        repo.setWebhookSecretEncrypted(encryptor.encrypt(webhookSecret));
        if (request.accessToken() != null && !request.accessToken().isBlank()) {
            repo.setAccessTokenEncrypted(encryptor.encrypt(request.accessToken()));
        }
        repositories.save(repo);
        auditService.record(principal.userId(), "REPO_CONNECT", "Repository", repo.getId().toString(),
                Map.of("fullName", repo.getFullName()));
        return Map.of(
                "repository", Dto.RepositoryView.from(repo),
                "webhookSecret", webhookSecret,
                "webhookUrl", "/webhooks/github");
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','TEAM_LEAD')")
    public Dto.RepositoryView update(@PathVariable UUID id, @RequestBody UpdateRequest request,
                                     @AuthenticationPrincipal AuthPrincipal principal) {
        ConnectedRepository repo = repositories.findById(id).orElseThrow();
        repo.applyConfig(request.passThreshold(), request.blockThreshold(), request.confidenceThreshold(),
                request.aiReviewEnabled(), request.staticAnalysisEnabled(), request.excludedPaths(),
                request.analysisConfig(), request.commentSeverityThreshold());
        if (request.accessToken() != null && !request.accessToken().isBlank()) {
            repo.setAccessTokenEncrypted(encryptor.encrypt(request.accessToken()));
        }
        repositories.save(repo);
        auditService.record(principal.userId(), "REPO_CONFIG_UPDATE", "Repository", id.toString(), Map.of());
        return Dto.RepositoryView.from(repo);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public void disconnect(@PathVariable UUID id, @AuthenticationPrincipal AuthPrincipal principal) {
        ConnectedRepository repo = repositories.findById(id).orElseThrow();
        repo.disconnect();
        repositories.save(repo);
        auditService.record(principal.userId(), "REPO_DISCONNECT", "Repository", id.toString(),
                Map.of("fullName", repo.getFullName()));
    }

    @GetMapping("/{id}/analysis-config")
    public Map<String, Object> analysisConfig(@PathVariable UUID id) {
        ConnectedRepository repo = repositories.findById(id).orElseThrow();
        return Map.of(
                "excludedPaths", repo.getExcludedPaths(),
                "analysisConfig", repo.getAnalysisConfig(),
                "staticAnalysisEnabled", repo.isStaticAnalysisEnabled(),
                "aiReviewEnabled", repo.isAiReviewEnabled());
    }

    @PutMapping("/{id}/analysis-config")
    @PreAuthorize("hasAnyRole('ADMIN','TEAM_LEAD')")
    public Map<String, Object> updateAnalysisConfig(@PathVariable UUID id, @RequestBody AnalysisConfigRequest request,
                                                    @AuthenticationPrincipal AuthPrincipal principal) {
        ConnectedRepository repo = repositories.findById(id).orElseThrow();
        repo.applyConfig(null, null, null, null, null, request.excludedPaths(), request.analysisConfig(), null);
        repositories.save(repo);
        auditService.record(principal.userId(), "ANALYSIS_CONFIG_UPDATE", "Repository", id.toString(), Map.of());
        return analysisConfig(id);
    }

    private Team resolveTeam(UUID teamId, AuthPrincipal principal) {
        if (principal.role() == Role.ADMIN && teamId != null) {
            return teams.findById(teamId).orElseThrow();
        }
        if (principal.teamId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "User has no team");
        }
        return teams.findById(principal.teamId()).orElseThrow();
    }

    private Map<String, Object> webhookView(WebhookEvent event) {
        return Map.of(
                "id", event.getId(),
                "eventType", event.getEventType(),
                "action", event.getAction() == null ? "" : event.getAction(),
                "status", event.getProcessingStatus().name(),
                "receivedAt", event.getReceivedAt());
    }

    private String randomSecret() {
        byte[] bytes = new byte[24];
        random.nextBytes(bytes);
        return HexFormat.of().formatHex(bytes);
    }

    public record ConnectRequest(@NotBlank String fullName, String htmlUrl, Long githubRepoId, UUID teamId,
                                 String accessToken) {
    }

    public record UpdateRequest(Integer passThreshold, Integer blockThreshold, BigDecimal confidenceThreshold,
                                Boolean aiReviewEnabled, Boolean staticAnalysisEnabled, List<String> excludedPaths,
                                Map<String, Object> analysisConfig, String commentSeverityThreshold,
                                String accessToken) {
    }

    public record AnalysisConfigRequest(List<String> excludedPaths, Map<String, Object> analysisConfig) {
    }
}
