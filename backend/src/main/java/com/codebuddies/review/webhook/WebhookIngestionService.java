package com.codebuddies.review.webhook;

import com.codebuddies.review.domain.ConnectedRepository;
import com.codebuddies.review.domain.PullRequest;
import com.codebuddies.review.domain.ReviewStatus;
import com.codebuddies.review.domain.WebhookEvent;
import com.codebuddies.review.domain.WebhookProcessingStatus;
import com.codebuddies.review.orchestration.ReviewOrchestrator;
import com.codebuddies.review.repo.ConnectedRepositoryRepository;
import com.codebuddies.review.repo.PullRequestRepository;
import com.codebuddies.review.repo.ReviewRepository;
import com.codebuddies.review.repo.WebhookEventRepository;
import com.codebuddies.review.security.AesGcmEncryptor;
import com.codebuddies.review.security.HmacSha256;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.Executor;

@Service
public class WebhookIngestionService {

    private static final Logger log = LoggerFactory.getLogger(WebhookIngestionService.class);

    private final WebhookEventRepository events;
    private final ConnectedRepositoryRepository repositories;
    private final PullRequestRepository pullRequests;
    private final ReviewRepository reviews;
    private final ReviewOrchestrator orchestrator;
    private final AesGcmEncryptor encryptor;
    private final ObjectMapper objectMapper;
    private final Executor webhookExecutor;

    public WebhookIngestionService(WebhookEventRepository events, ConnectedRepositoryRepository repositories,
                                   PullRequestRepository pullRequests, ReviewRepository reviews,
                                   ReviewOrchestrator orchestrator, AesGcmEncryptor encryptor,
                                   ObjectMapper objectMapper, @Qualifier("webhookExecutor") Executor webhookExecutor) {
        this.events = events;
        this.repositories = repositories;
        this.pullRequests = pullRequests;
        this.reviews = reviews;
        this.orchestrator = orchestrator;
        this.encryptor = encryptor;
        this.objectMapper = objectMapper;
        this.webhookExecutor = webhookExecutor;
    }

    @Transactional
    public WebhookAcceptResult ingest(String eventType, String deliveryId, String signature, byte[] rawBody) {
        if (deliveryId != null && events.existsByGithubDeliveryId(deliveryId)) {
            log.info("Duplicate GitHub delivery {}", deliveryId);
            return WebhookAcceptResult.duplicate();
        }

        Map<String, Object> payload;
        try {
            payload = objectMapper.readValue(rawBody, new TypeReference<>() {
            });
        } catch (Exception e) {
            events.save(WebhookEvent.stored(deliveryId, eventType, null, null, Map.of(), false,
                    WebhookProcessingStatus.REJECTED, "malformed json"));
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Malformed JSON");
        }

        String fullName = extractRepo(payload);
        Optional<ConnectedRepository> repoOpt = fullName == null
                ? Optional.empty()
                : repositories.findByFullNameIgnoreCase(fullName).filter(ConnectedRepository::isConnected);

        if (repoOpt.isEmpty()) {
            events.save(WebhookEvent.stored(deliveryId, eventType, action(payload), fullName, payload, false,
                    WebhookProcessingStatus.REJECTED, "unregistered repository"));
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Repository not registered");
        }

        ConnectedRepository repo = repoOpt.get();
        String secret = repo.getWebhookSecretEncrypted() == null ? "" : encryptor.decrypt(repo.getWebhookSecretEncrypted());
        boolean valid = HmacSha256.matches(secret, rawBody, signature);
        if (!valid) {
            events.save(WebhookEvent.stored(deliveryId, eventType, action(payload), fullName, payload, false,
                    WebhookProcessingStatus.REJECTED, "invalid hmac"));
            log.warn("Invalid HMAC for delivery {} repo {}", deliveryId, fullName);
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid signature");
        }

        if (!"pull_request".equals(eventType)) {
            WebhookEvent stored = events.save(WebhookEvent.stored(deliveryId, eventType, action(payload), fullName,
                    payload, true, WebhookProcessingStatus.IGNORED, "unsupported event"));
            return WebhookAcceptResult.ignored(stored.getId());
        }

        WebhookEvent stored = WebhookEvent.stored(deliveryId, eventType, action(payload), fullName, payload, true,
                WebhookProcessingStatus.STORED, null);
        stored.markQueued();
        events.save(stored);
        webhookExecutor.execute(() -> process(stored.getId()));
        return WebhookAcceptResult.accepted(stored.getId());
    }

    @Transactional
    public void process(java.util.UUID eventId) {
        WebhookEvent event = events.findById(eventId).orElseThrow();
        try {
            Map<String, Object> payload = event.getRawPayload();
            String action = event.getAction();
            ConnectedRepository repo = repositories.findByFullNameIgnoreCase(event.getRepositoryFullName()).orElseThrow();
            Map<String, Object> prNode = (Map<String, Object>) payload.get("pull_request");
            if (prNode == null) {
                event.markIgnored("missing pull_request");
                events.save(event);
                return;
            }
            int number = ((Number) prNode.get("number")).intValue();
            Long githubId = prNode.get("id") == null ? null : ((Number) prNode.get("id")).longValue();
            String title = String.valueOf(prNode.getOrDefault("title", ""));
            String body = prNode.get("body") == null ? "" : String.valueOf(prNode.get("body"));
            Map<String, Object> user = (Map<String, Object>) prNode.get("user");
            String author = user == null ? null : String.valueOf(user.get("login"));
            Map<String, Object> head = (Map<String, Object>) prNode.get("head");
            Map<String, Object> base = (Map<String, Object>) prNode.get("base");
            String headSha = head == null ? null : String.valueOf(head.get("sha"));
            String baseSha = base == null ? null : String.valueOf(base.get("sha"));
            String htmlUrl = String.valueOf(prNode.get("html_url"));
            boolean merged = Boolean.TRUE.equals(prNode.get("merged"));

            PullRequest pr = pullRequests.findByRepositoryIdAndNumber(repo.getId(), number)
                    .orElseGet(() -> PullRequest.open(repo, number, githubId, title, body, author, headSha, baseSha, htmlUrl));

            if ("closed".equals(action)) {
                pr.close(merged);
                pullRequests.save(pr);
                List<ReviewStatus> statuses = List.of(ReviewStatus.QUEUED, ReviewStatus.RUNNING);
                reviews.findByPullRequestIdAndStatusIn(pr.getId(), statuses)
                        .forEach(r -> {
                            r.cancel();
                            reviews.save(r);
                        });
                event.markProcessed();
                events.save(event);
                return;
            }

            if ("opened".equals(action) || "synchronize".equals(action) || "reopened".equals(action)) {
                if (pr.getId() != null && pullRequests.existsById(pr.getId())) {
                    pr.synchronize(title, body, headSha);
                }
                pullRequests.save(pr);
                orchestrator.queue(pr);
                event.markProcessed();
                events.save(event);
                return;
            }

            event.markIgnored("unsupported pull_request action " + action);
            events.save(event);
        } catch (Exception e) {
            event.markFailed(e.getMessage());
            events.save(event);
            log.error("Failed processing webhook {}", eventId, e);
        }
    }

    @SuppressWarnings("unchecked")
    private String extractRepo(Map<String, Object> payload) {
        Object repo = payload.get("repository");
        if (repo instanceof Map<?, ?> map) {
            Object full = map.get("full_name");
            return full == null ? null : full.toString();
        }
        return null;
    }

    private String action(Map<String, Object> payload) {
        Object action = payload.get("action");
        return action == null ? null : action.toString();
    }

    public record WebhookAcceptResult(String status, java.util.UUID eventId) {
        static WebhookAcceptResult duplicate() {
            return new WebhookAcceptResult("duplicate", null);
        }

        static WebhookAcceptResult ignored(java.util.UUID id) {
            return new WebhookAcceptResult("ignored", id);
        }

        static WebhookAcceptResult accepted(java.util.UUID id) {
            return new WebhookAcceptResult("accepted", id);
        }
    }
}
