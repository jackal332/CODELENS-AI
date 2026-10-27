package com.codebuddies.review.api;

import com.codebuddies.review.domain.Finding;
import com.codebuddies.review.domain.FindingCategory;
import com.codebuddies.review.domain.Review;
import com.codebuddies.review.repo.ConnectedRepositoryRepository;
import com.codebuddies.review.repo.FindingRepository;
import com.codebuddies.review.repo.ReviewRepository;
import com.codebuddies.review.repo.UserAccountRepository;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/analytics")
@Transactional(readOnly = true)
public class AnalyticsController {

    private final ReviewRepository reviews;
    private final FindingRepository findings;
    private final ConnectedRepositoryRepository repositories;
    private final UserAccountRepository users;

    public AnalyticsController(ReviewRepository reviews, FindingRepository findings,
                               ConnectedRepositoryRepository repositories, UserAccountRepository users) {
        this.reviews = reviews;
        this.findings = findings;
        this.repositories = repositories;
        this.users = users;
    }

    @GetMapping("/quality-trend")
    public List<Map<String, Object>> qualityTrend(@RequestParam(required = false) UUID repositoryId) {
        return reviews.findAll().stream()
                .filter(r -> r.getQualityScore() != null && r.getCompletedAt() != null)
                .filter(r -> repositoryId == null
                        || r.getPullRequest().getRepository().getId().equals(repositoryId))
                .collect(Collectors.groupingBy(
                        r -> LocalDate.ofInstant(r.getCompletedAt(), ZoneOffset.UTC),
                        Collectors.averagingInt(Review::getQualityScore)))
                .entrySet().stream()
                .sorted(Map.Entry.comparingByKey())
                .map(e -> Map.<String, Object>of("date", e.getKey().toString(), "avgScore", e.getValue()))
                .toList();
    }

    @GetMapping("/issue-frequency")
    public List<Map<String, Object>> issueFrequency() {
        Map<FindingCategory, Long> counts = findings.findAll().stream()
                .collect(Collectors.groupingBy(Finding::getCategory, Collectors.counting()));
        return counts.entrySet().stream()
                .sorted(Map.Entry.<FindingCategory, Long>comparingByValue().reversed())
                .map(e -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("category", e.getKey().name());
                    row.put("count", e.getValue());
                    return row;
                })
                .toList();
    }

    @GetMapping("/dashboard")
    public Map<String, Object> dashboard() {
        List<Review> all = reviews.findAll();
        long completed = all.stream().filter(r -> r.getQualityScore() != null).count();
        double avg = all.stream().filter(r -> r.getQualityScore() != null)
                .mapToInt(Review::getQualityScore).average().orElse(0);
        long critical = findings.findAll().stream()
                .filter(f -> f.getSeverity().name().equals("CRITICAL") && f.getStatus().name().equals("OPEN"))
                .count();
        return Map.of(
                "reviewsCompleted", completed,
                "averageScore", avg,
                "openCriticalFindings", critical,
                "totalFindings", findings.count(),
                "totalRepositories", repositories.count(),
                "activeUsers7d", users.count(),
                "prsThisMonth", completed);
    }
}
