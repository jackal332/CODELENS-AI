package com.codebuddies.review.ai;

import com.codebuddies.review.config.AppProperties;
import com.codebuddies.review.domain.FindingCategory;
import com.codebuddies.review.domain.FindingSeverity;
import com.codebuddies.review.domain.FindingSource;
import com.codebuddies.review.orchestration.CandidateFinding;
import com.fasterxml.jackson.databind.JsonNode;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;

@Component
public class AiReviewClient {

    private static final Logger log = LoggerFactory.getLogger(AiReviewClient.class);
    private final RestClient restClient;
    private final AppProperties properties;
    private final AtomicInteger consecutiveFailures = new AtomicInteger();
    private volatile Instant openUntil = Instant.EPOCH;

    public AiReviewClient(RestClient.Builder builder, AppProperties properties) {
        this.properties = properties;
        this.restClient = builder
                .baseUrl(properties.getAi().getBaseUrl())
                .build();
    }

    public boolean isOpen() {
        return Instant.now().isBefore(openUntil);
    }

    public List<CandidateFinding> review(String prId, String commitSha, List<Map<String, String>> files,
                                         String title, String description) {
        if (isOpen()) {
            throw new IllegalStateException("AI circuit breaker is open");
        }
        try {
            JsonNode response = restClient.post()
                    .uri("/api/internal/ai-review")
                    .header("Authorization", "Bearer " + properties.getAi().getSharedSecret())
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of(
                            "pr_id", prId,
                            "commit_sha", commitSha,
                            "files", files,
                            "metadata", Map.of("title", nvl(title), "description", nvl(description))))
                    .retrieve()
                    .body(JsonNode.class);
            consecutiveFailures.set(0);
            return parse(response);
        } catch (RestClientException | IllegalStateException e) {
            int failures = consecutiveFailures.incrementAndGet();
            if (failures >= properties.getAi().getCircuitFailures()) {
                openUntil = Instant.now().plus(properties.getAi().getCooldown());
                log.warn("AI circuit breaker opened after {} failures", failures);
            }
            throw e;
        }
    }

    private List<CandidateFinding> parse(JsonNode response) {
        List<CandidateFinding> findings = new ArrayList<>();
        if (response == null || !response.has("findings")) {
            return findings;
        }
        for (JsonNode node : response.get("findings")) {
            FindingCategory category;
            FindingSeverity severity;
            try {
                category = FindingCategory.valueOf(node.path("category").asText().toUpperCase());
                severity = FindingSeverity.valueOf(node.path("severity").asText().toUpperCase());
            } catch (IllegalArgumentException ex) {
                continue;
            }
            findings.add(new CandidateFinding(
                    category,
                    severity,
                    node.path("file_path").asText(),
                    node.path("line").asInt(),
                    node.path("line").asInt(),
                    node.path("message").asText(),
                    node.path("suggested_fix").asText(null),
                    BigDecimal.valueOf(node.path("confidence").asDouble(0.5)),
                    FindingSource.AI,
                    List.of("ai"),
                    null
            ));
        }
        return findings;
    }

    private static String nvl(String value) {
        return value == null ? "" : value;
    }
}
