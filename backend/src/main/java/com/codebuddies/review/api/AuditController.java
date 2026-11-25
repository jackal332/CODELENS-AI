package com.codebuddies.review.api;

import com.codebuddies.review.domain.AuditLog;
import com.codebuddies.review.repo.AuditLogRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@RestController
public class AuditController {

    private final AuditLogRepository auditLogs;

    public AuditController(AuditLogRepository auditLogs) {
        this.auditLogs = auditLogs;
    }

    /**
     * Query audit logs with filters and pagination
     */
    @GetMapping("/api/audit-log")
    @PreAuthorize("hasAnyRole('ADMIN','TEAM_LEAD')")
    public Page<AuditLog> query(@RequestParam(required = false) UUID userId,
                                @RequestParam(required = false) String action,
                                @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
                                Instant from,
                                @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
                                Instant to,
                                @RequestParam(defaultValue = "0") int page,
                                @RequestParam(defaultValue = "50") int size,
                                Pageable pageable) {
        Specification<AuditLog> spec = Specification.where(null);
        if (userId != null) {
            spec = spec.and((root, q, cb) -> cb.equal(root.get("actorId"), userId));
        }
        if (action != null) {
            spec = spec.and((root, q, cb) -> cb.equal(root.get("action"), action));
        }
        if (from != null) {
            spec = spec.and((root, q, cb) -> cb.greaterThanOrEqualTo(root.get("createdAt"), from));
        }
        if (to != null) {
            spec = spec.and((root, q, cb) -> cb.lessThanOrEqualTo(root.get("createdAt"), to));
        }
        
        Pageable sortedPageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        return auditLogs.findAll(spec, sortedPageable);
    }

    /**
     * Get audit logs for a specific user
     */
    @GetMapping("/api/audit-log/user/{userId}")
    @PreAuthorize("hasAnyRole('ADMIN','TEAM_LEAD')")
    public Page<AuditLog> getUserAuditLogs(@PathVariable UUID userId,
                                           @RequestParam(defaultValue = "0") int page,
                                           @RequestParam(defaultValue = "50") int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        Specification<AuditLog> spec = (root, q, cb) -> cb.equal(root.get("actorId"), userId);
        return auditLogs.findAll(spec, pageable);
    }

    /**
     * Get audit logs by action type
     */
    @GetMapping("/api/audit-log/action/{action}")
    @PreAuthorize("hasRole('ADMIN')")
    public Page<AuditLog> getByAction(@PathVariable String action,
                                      @RequestParam(defaultValue = "0") int page,
                                      @RequestParam(defaultValue = "50") int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        Specification<AuditLog> spec = (root, q, cb) -> cb.equal(root.get("action"), action);
        return auditLogs.findAll(spec, pageable);
    }

    /**
     * Get specific audit log entry
     */
    @GetMapping("/api/audit-log/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','TEAM_LEAD')")
    public ResponseEntity<AuditLog> getAuditLogEntry(@PathVariable UUID id) {
        return auditLogs.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    /**
     * Get audit summary statistics
     */
    @GetMapping("/api/audit-log/summary/stats")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> getSummary() {
        Instant last24Hours = Instant.now().minus(24, ChronoUnit.HOURS);
        Instant last7Days = Instant.now().minus(7, ChronoUnit.DAYS);
        
        List<AuditLog> logs24h = auditLogs.findByCreatedAtAfter(last24Hours);
        List<AuditLog> logs7d = auditLogs.findByCreatedAtAfter(last7Days);
        
        Map<String, Long> actionCounts = logs7d.stream()
                .collect(Collectors.groupingBy(AuditLog::getAction, Collectors.counting()));
        
        Map<String, Long> entityCounts = logs7d.stream()
                .collect(Collectors.groupingBy(AuditLog::getEntityType, Collectors.counting()));
        
        return Map.of(
                "totalLogs24h", logs24h.size(),
                "totalLogs7d", logs7d.size(),
                "actionBreakdown", actionCounts,
                "entityBreakdown", entityCounts,
                "uniqueUsers", logs7d.stream().map(AuditLog::getActorId).distinct().count()
        );
    }

    /**
     * Get recent audit activity
     */
    @GetMapping("/api/audit-log/recent")
    @PreAuthorize("hasAnyRole('ADMIN','TEAM_LEAD')")
    public List<Map<String, Object>> getRecentActivity(@RequestParam(defaultValue = "20") int limit) {
        Pageable pageable = PageRequest.of(0, limit, Sort.by(Sort.Direction.DESC, "createdAt"));
        return auditLogs.findAll(pageable).getContent().stream()
                .map(this::toView)
                .toList();
    }

    /**
     * Get audit logs by date range
     */
    @GetMapping("/api/audit-log/range")
    @PreAuthorize("hasRole('ADMIN')")
    public Page<AuditLog> getByDateRange(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant to,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        Specification<AuditLog> spec = (root, q, cb) -> cb.and(
                cb.greaterThanOrEqualTo(root.get("createdAt"), from),
                cb.lessThanOrEqualTo(root.get("createdAt"), to)
        );
        return auditLogs.findAll(spec, pageable);
    }

    /**
     * Convert AuditLog to view DTO
     */
    private Map<String, Object> toView(AuditLog log) {
        Map<String, Object> view = new LinkedHashMap<>();
        view.put("id", log.getId());
        view.put("actorId", log.getActorId());
        view.put("action", log.getAction());
        view.put("entityType", log.getEntityType());
        view.put("entityId", log.getEntityId());
        view.put("changes", log.getChanges());
        view.put("createdAt", log.getCreatedAt());
        return view;
    }
}
