package com.codebuddies.review.api;

import com.codebuddies.review.domain.SecurityEvent;
import com.codebuddies.review.repo.SecurityEventRepository;
import com.codebuddies.review.security.AuthPrincipal;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/security")
public class SecurityController {

    private final SecurityEventRepository securityEvents;

    public SecurityController(SecurityEventRepository securityEvents) {
        this.securityEvents = securityEvents;
    }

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

    @GetMapping("/events/me")
    public List<Map<String, Object>> myEvents(@AuthenticationPrincipal AuthPrincipal principal) {
        List<SecurityEvent> events = securityEvents.findByUserIdOrderByCreatedAtDesc(principal.userId());
        return events.stream().map(this::toView).toList();
    }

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
