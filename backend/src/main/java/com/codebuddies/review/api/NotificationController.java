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

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationRepository notifications;

    public NotificationController(NotificationRepository notifications) {
        this.notifications = notifications;
    }

    @GetMapping
    public List<Notification> list(@AuthenticationPrincipal AuthPrincipal principal) {
        return notifications.findByUserIdOrderByCreatedAtDesc(principal.userId());
    }

    @PostMapping("/{id}/read")
    public Notification markRead(@PathVariable UUID id, @AuthenticationPrincipal AuthPrincipal principal) {
        Notification notification = notifications.findById(id).orElseThrow();
        if (!notification.getUserId().equals(principal.userId())) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.FORBIDDEN);
        }
        notification.markRead();
        return notifications.save(notification);
    }
}
