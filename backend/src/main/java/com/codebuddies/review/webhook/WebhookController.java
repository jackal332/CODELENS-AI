package com.codebuddies.review.webhook;

import com.codebuddies.review.domain.WebhookEvent;
import com.codebuddies.review.repo.WebhookEventRepository;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

import java.io.IOException;
import java.util.UUID;

@RestController
public class WebhookController {

    private final WebhookIngestionService ingestionService;
    private final WebhookEventRepository events;

    public WebhookController(WebhookIngestionService ingestionService, WebhookEventRepository events) {
        this.ingestionService = ingestionService;
        this.events = events;
    }

    @PostMapping("/webhooks/github")
    public WebhookIngestionService.WebhookAcceptResult github(
            @RequestHeader(value = "X-GitHub-Event", required = false) String event,
            @RequestHeader(value = "X-GitHub-Delivery", required = false) String delivery,
            @RequestHeader(value = "X-Hub-Signature-256", required = false) String signature,
            HttpServletRequest request) throws IOException {
        byte[] body = request.getInputStream().readAllBytes();
        return ingestionService.ingest(event, delivery, signature, body);
    }

    @PostMapping("/webhooks/gitlab")
    public void gitlab() {
        throw new org.springframework.web.server.ResponseStatusException(
                org.springframework.http.HttpStatus.NOT_IMPLEMENTED, "GitLab is Phase 2");
    }

    @GetMapping("/api/webhook-events/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public WebhookEvent get(@PathVariable UUID id) {
        return events.findById(id).orElseThrow();
    }
}
