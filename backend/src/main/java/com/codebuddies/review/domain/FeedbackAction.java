package com.codebuddies.review.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "feedback_actions")
public class FeedbackAction {

    @Id
    private UUID id;

    @Column(name = "finding_id", nullable = false)
    private UUID findingId;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private FeedbackKind action;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    public static FeedbackAction record(UUID findingId, UUID userId, FeedbackKind action) {
        FeedbackAction fa = new FeedbackAction();
        fa.id = UUID.randomUUID();
        fa.findingId = findingId;
        fa.userId = userId;
        fa.action = action;
        fa.createdAt = Instant.now();
        return fa;
    }

    public UUID getId() {
        return id;
    }

    public UUID getFindingId() {
        return findingId;
    }

    public UUID getUserId() {
        return userId;
    }

    public FeedbackKind getAction() {
        return action;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
