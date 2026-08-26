package com.codebuddies.review.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

@Entity
@Table(name = "webhook_events")
public class WebhookEvent {

    @Id
    private UUID id;

    @Column(name = "github_delivery_id", unique = true)
    private String githubDeliveryId;

    @Column(name = "event_type", nullable = false)
    private String eventType;

    private String action;

    @Column(name = "repository_full_name")
    private String repositoryFullName;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "raw_payload", nullable = false)
    private Map<String, Object> rawPayload;

    @Column(name = "signature_valid", nullable = false)
    private boolean signatureValid;

    @Enumerated(EnumType.STRING)
    @Column(name = "processing_status", nullable = false)
    private WebhookProcessingStatus processingStatus;

    @Column(name = "error_message")
    private String errorMessage;

    @Column(name = "received_at", nullable = false)
    private Instant receivedAt;

    @Column(name = "processed_at")
    private Instant processedAt;

    public static WebhookEvent stored(String deliveryId, String eventType, String action, String repo,
                                      Map<String, Object> payload, boolean signatureValid,
                                      WebhookProcessingStatus status, String error) {
        WebhookEvent event = new WebhookEvent();
        event.id = UUID.randomUUID();
        event.githubDeliveryId = deliveryId;
        event.eventType = eventType;
        event.action = action;
        event.repositoryFullName = repo;
        event.rawPayload = payload;
        event.signatureValid = signatureValid;
        event.processingStatus = status;
        event.errorMessage = error;
        event.receivedAt = Instant.now();
        return event;
    }

    public void markQueued() {
        this.processingStatus = WebhookProcessingStatus.QUEUED;
    }

    public void markProcessed() {
        this.processingStatus = WebhookProcessingStatus.PROCESSED;
        this.processedAt = Instant.now();
    }

    public void markIgnored(String reason) {
        this.processingStatus = WebhookProcessingStatus.IGNORED;
        this.errorMessage = reason;
        this.processedAt = Instant.now();
    }

    public void markFailed(String reason) {
        this.processingStatus = WebhookProcessingStatus.FAILED;
        this.errorMessage = reason;
        this.processedAt = Instant.now();
    }

    public UUID getId() {
        return id;
    }

    public String getGithubDeliveryId() {
        return githubDeliveryId;
    }

    public String getEventType() {
        return eventType;
    }

    public String getAction() {
        return action;
    }

    public String getRepositoryFullName() {
        return repositoryFullName;
    }

    public Map<String, Object> getRawPayload() {
        return rawPayload;
    }

    public WebhookProcessingStatus getProcessingStatus() {
        return processingStatus;
    }

    public Instant getReceivedAt() {
        return receivedAt;
    }
}
