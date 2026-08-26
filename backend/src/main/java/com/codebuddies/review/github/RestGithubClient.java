package com.codebuddies.review.github;

import com.codebuddies.review.config.AppProperties;
import com.fasterxml.jackson.databind.JsonNode;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.LinkedHashMap;
import java.util.Map;

@Component
public class RestGithubClient implements GithubClient {

    private static final Logger log = LoggerFactory.getLogger(RestGithubClient.class);
    private final RestClient restClient;

    public RestGithubClient(RestClient.Builder builder, AppProperties properties) {
        this.restClient = builder.baseUrl(properties.getGithub().getApiBase()).build();
    }

    @Override
    public Map<String, String> fetchPullRequestDiffs(String fullName, int number, String token) {
        String[] parts = split(fullName);
        JsonNode files = restClient.get()
                .uri("/repos/{owner}/{name}/pulls/{number}/files?per_page=100", parts[0], parts[1], number)
                .header("Authorization", "Bearer " + token)
                .header("Accept", "application/vnd.github+json")
                .retrieve()
                .body(JsonNode.class);
        Map<String, String> diffs = new LinkedHashMap<>();
        if (files != null && files.isArray()) {
            for (JsonNode file : files) {
                String path = file.path("filename").asText();
                String patch = file.path("patch").asText(null);
                if (patch != null) {
                    diffs.put(path, patch);
                }
            }
        }
        return diffs;
    }

    @Override
    public void postOrUpdateSummaryComment(String fullName, int number, String token, Long existingCommentId, String body) {
        try {
            String[] parts = split(fullName);
            if (existingCommentId != null) {
                restClient.patch()
                        .uri("/repos/{owner}/{name}/issues/comments/{id}", parts[0], parts[1], existingCommentId)
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(Map.of("body", body))
                        .retrieve()
                        .toBodilessEntity();
                return;
            }
            restClient.post()
                    .uri("/repos/{owner}/{name}/issues/{number}/comments", parts[0], parts[1], number)
                    .header("Authorization", "Bearer " + token)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("body", body))
                    .retrieve()
                    .toBodilessEntity();
        } catch (Exception e) {
            log.warn("Failed to post GitHub summary comment: {}", e.getMessage());
        }
    }

    @Override
    public void postInlineComment(String fullName, int number, String commitSha, String token,
                                  String path, int line, String body) {
        try {
            String[] parts = split(fullName);
            restClient.post()
                    .uri("/repos/{owner}/{name}/pulls/{number}/comments", parts[0], parts[1], number)
                    .header("Authorization", "Bearer " + token)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of(
                            "body", body,
                            "commit_id", commitSha,
                            "path", path,
                            "line", line,
                            "side", "RIGHT"))
                    .retrieve()
                    .toBodilessEntity();
        } catch (Exception e) {
            log.warn("Failed to post inline comment on {}:{}: {}", path, line, e.getMessage());
        }
    }

    @Override
    public void setCommitStatus(String fullName, String sha, String token, String state, String description) {
        try {
            String[] parts = split(fullName);
            restClient.post()
                    .uri("/repos/{owner}/{name}/statuses/{sha}", parts[0], parts[1], sha)
                    .header("Authorization", "Bearer " + token)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of(
                            "state", state,
                            "description", description,
                            "context", "ai-code-review/quality-gate"))
                    .retrieve()
                    .toBodilessEntity();
        } catch (Exception e) {
            log.warn("Failed to set commit status: {}", e.getMessage());
        }
    }

    private static String[] split(String fullName) {
        int slash = fullName.indexOf('/');
        if (slash < 0) {
            throw new IllegalArgumentException("Repository full name must be owner/name");
        }
        return new String[]{fullName.substring(0, slash), fullName.substring(slash + 1)};
    }
}
