package com.codebuddies.review.api;

import com.codebuddies.review.domain.SecurityEvent;
import com.codebuddies.review.domain.SecurityEventType;
import com.codebuddies.review.repo.SecurityEventRepository;
import com.codebuddies.review.security.AuthPrincipal;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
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
@RequestMapping("/api/security")
public class SecurityController {

    private final SecurityEventRepository securityEvents;

    public SecurityController(SecurityEventRepository securityEvents) {
        this.securityEvents = securityEvents;
    }

    /**
     * List all security events with optional filters (admin only)
     */
    @GetMapping("/events")
    @PreAuthorize("hasRole('ADMIN')")
    public List<Map<String, Object>> listEvents(
            @RequestParam(required = false) String email,
            @RequestParam(required = false) String result,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant to,
            @AuthenticationPrincipal AuthPrincipal principal
    ) {
        Boolean success = result != null && !result.equals("All") ? 
            result.equalsIgnoreCase("success") : null;
        
        List<SecurityEvent> events;
        if (email != null || success != null || from != null || to != null) {
            events = securityEvents.findByFilters(
                email != null && !email.isBlank() ? email : null,
                success,
                from,
                to
            );
        } else {
            events = securityEvents.findTop100ByOrderByCreatedAtDesc();
        }
        
        return events.stream().map(this::toView).toList();
    }

    /**
     * Get user's own security events
     */
    @GetMapping("/events/me")
    public List<Map<String, Object>> myEvents(@AuthenticationPrincipal AuthPrincipal principal) {
        List<SecurityEvent> events = securityEvents.findByUserIdOrderByCreatedAtDesc(principal.userId());
        return events.stream().map(this::toView).toList();
    }

    /**
     * Get security events for a specific user (admin only)
     */
    @GetMapping("/events/user/{userId}")
    @PreAuthorize("hasRole('ADMIN')")
    public List<Map<String, Object>> userEvents(@PathVariable UUID userId) {
        List<SecurityEvent> events = securityEvents.findByUserIdOrderByCreatedAtDesc(userId);
        return events.stream().map(this::toView).toList();
    }

    /**
     * Get security events by email
     */
    @GetMapping("/events/email/{email}")
    @PreAuthorize("hasRole('ADMIN')")
    public List<Map<String, Object>> emailEvents(@PathVariable String email) {
        List<SecurityEvent> events = securityEvents.findByEmailOrderByCreatedAtDesc(email);
        return events.stream().map(this::toView).toList();
    }

    /**
     * Get security summary statistics
     */
    @GetMapping("/summary")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> getSummary() {
        Instant last24Hours = Instant.now().minus(24, ChronoUnit.HOURS);
        Instant last7Days = Instant.now().minus(7, ChronoUnit.DAYS);
        
        List<SecurityEvent> events24h = securityEvents.findByCreatedAtBetweenOrderByCreatedAtDesc(last24Hours, Instant.now());
        List<SecurityEvent> events7d = securityEvents.findByCreatedAtBetweenOrderByCreatedAtDesc(last7Days, Instant.now());
        
        long failed24h = events24h.stream().filter(e -> !e.isSuccess()).count();
        long failed7d = events7d.stream().filter(e -> !e.isSuccess()).count();
        
        Map<SecurityEventType, Long> eventTypes = events7d.stream()
                .collect(Collectors.groupingBy(SecurityEvent::getEventType, Collectors.counting()));
        
        return Map.of(
                "totalEvents24h", events24h.size(),
                "failedLogins24h", failed24h,
                "totalEvents7d", events7d.size(),
                "failedLogins7d", failed7d,
                "eventTypeBreakdown", eventTypes
        );
    }

    /**
     * Get failed login attempts
     */
    @GetMapping("/failed-logins")
    @PreAuthorize("hasRole('ADMIN')")
    public List<Map<String, Object>> getFailedLogins(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant to
    ) {
        Instant defaultFrom = from != null ? from : Instant.now().minus(7, ChronoUnit.DAYS);
        Instant defaultTo = to != null ? to : Instant.now();
        
        List<SecurityEvent> events = securityEvents.findByCreatedAtBetweenOrderByCreatedAtDesc(defaultFrom, defaultTo);
        return events.stream()
                .filter(e -> !e.isSuccess())
                .map(this::toView)
                .toList();
    }

    /**
     * Get login success rate
     */
    @GetMapping("/login-stats")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> getLoginStats() {
        Instant last24Hours = Instant.now().minus(24, ChronoUnit.HOURS);
        List<SecurityEvent> events = securityEvents.findByCreatedAtBetweenOrderByCreatedAtDesc(last24Hours, Instant.now());
        
        long totalLogins = events.stream()
                .filter(e -> e.getEventType() == SecurityEventType.LOGIN_SUCCESS || 
                           e.getEventType() == SecurityEventType.LOGIN_FAILED)
                .count();
        
        long successfulLogins = events.stream()
                .filter(e -> e.getEventType() == SecurityEventType.LOGIN_SUCCESS)
                .count();
        
        long failedLogins = totalLogins - successfulLogins;
        double successRate = totalLogins > 0 ? (successfulLogins * 100.0) / totalLogins : 0;
        
        return Map.of(
                "totalLoginAttempts", totalLogins,
                "successfulLogins", successfulLogins,
                "failedLogins", failedLogins,
                "successRate", String.format("%.2f%%", successRate)
        );
    }

    /**
     * Get event details by ID
     */
    @GetMapping("/events/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, Object>> getEventDetails(@PathVariable UUID id) {
        return securityEvents.findById(id)
                .map(event -> ResponseEntity.ok(toView(event)))
                .orElse(ResponseEntity.notFound().build());
    }

    /**
     * Convert SecurityEvent to view DTO
     */
    private Map<String, Object> toView(SecurityEvent event) {
        Map<String, Object> view = new LinkedHashMap<>();
        view.put("id", event.getId());
        view.put("userId", event.getUserId());
        view.put("email", event.getEmail());
        view.put("eventType", event.getEventType().name());
        view.put("success", event.isSuccess());
        view.put("ipAddress", event.getIpAddress());
        view.put("userAgent", event.getUserAgent());
        view.put("deviceInfo", event.getDeviceInfo());
        view.put("reason", event.getReason());
        view.put("createdAt", event.getCreatedAt());
        return view;
    }
}
