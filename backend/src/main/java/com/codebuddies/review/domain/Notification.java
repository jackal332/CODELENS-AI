package com.codebuddies.review.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "notifications")
public class Notification {

    @Id
    private UUID id;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(nullable = false)
    private String title;

    @Column(nullable = false, columnDefinition = "text")
    private String body;

    @Column
    private String type;

    @Column
    private String severity;

    @Column(name = "link_path")
    private String linkPath;

    @Column(name = "`read`", nullable = false)
    private boolean read;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    public static Notification create(UUID userId, String title, String body) {
        return create(userId, title, body, "SYSTEM", "INFO", null);
    }

    public static Notification create(UUID userId, String title, String body, String type, String severity,
                                      String linkPath) {
        Notification n = new Notification();
        n.id = UUID.randomUUID();
        n.userId = userId;
        n.title = title;
        n.body = body;
        n.type = type;
        n.severity = severity;
        n.linkPath = linkPath;
        n.read = false;
        n.createdAt = Instant.now();
        return n;
    }

    public void markRead() {
        this.read = true;
    }

    public void markUnread() {
        this.read = false;
    }

    public UUID getId() {
        return id;
    }

    public UUID getUserId() {
        return userId;
    }

    public String getTitle() {
        return title;
    }

    public String getBody() {
        return body;
    }

    public String getType() {
        return type;
    }

    public String getSeverity() {
        return severity;
    }

    public String getLinkPath() {
        return linkPath;
    }

    public boolean isRead() {
        return read;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
