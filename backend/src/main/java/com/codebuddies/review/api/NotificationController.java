package com.codebuddies.review.api;

import com.codebuddies.review.domain.Notification;
import com.codebuddies.review.repo.NotificationRepository;
import com.codebuddies.review.security.AuthPrincipal;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationRepository notifications;

    public NotificationController(NotificationRepository notifications) {
        this.notifications = notifications;
    }

    @GetMapping
    public List<Map<String, Object>> list(@AuthenticationPrincipal AuthPrincipal principal) {
        return notifications.findByUserIdOrderByCreatedAtDesc(principal.userId()).stream()
                .map(this::view)
                .toList();
    }

    @GetMapping("/unread-count")
    public Map<String, Long> unread(@AuthenticationPrincipal AuthPrincipal principal) {
        return Map.of("count", notifications.countByUserIdAndReadFalse(principal.userId()));
    }

    @PostMapping("/{id}/read")
    public Map<String, Object> markRead(@PathVariable UUID id, @AuthenticationPrincipal AuthPrincipal principal) {
        Notification notification = notifications.findById(id).orElseThrow();
        if (!notification.getUserId().equals(principal.userId())) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.FORBIDDEN);
        }
        notification.markRead();
        return view(notifications.save(notification));
    }

    @PostMapping("/read-all")
    public Map<String, Integer> markAll(@AuthenticationPrincipal AuthPrincipal principal) {
        List<Notification> unread = notifications.findByUserIdOrderByCreatedAtDesc(principal.userId()).stream()
                .filter(n -> !n.isRead())
                .toList();
        unread.forEach(Notification::markRead);
        notifications.saveAll(unread);
        return Map.of("updated", unread.size());
    }

    private Map<String, Object> view(Notification notification) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("id", notification.getId());
        body.put("userId", notification.getUserId());
        body.put("title", notification.getTitle());
        body.put("body", notification.getBody());
        body.put("type", notification.getType());
        body.put("severity", notification.getSeverity());
        body.put("link", notification.getLinkPath());
        body.put("read", notification.isRead());
        body.put("createdAt", notification.getCreatedAt());
        return body;
    }
}
