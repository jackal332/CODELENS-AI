package com.codebuddies.review.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "organization_settings")
public class OrganizationSettings {

    @Id
    private UUID id;

    @Column(nullable = false)
    private String name;

    @Column(name = "logo_url")
    private String logoUrl;

    @Column(name = "contact_email")
    private String contactEmail;

    @Column(name = "idle_timeout_minutes", nullable = false)
    private int idleTimeoutMinutes = 30;

    @Column(name = "min_password_length", nullable = false)
    private int minPasswordLength = 10;

    @Column(name = "default_pass_threshold", nullable = false)
    private int defaultPassThreshold = 80;

    @Column(name = "default_block_threshold", nullable = false)
    private int defaultBlockThreshold = 50;

    @Column(name = "ai_review_default", nullable = false)
    private boolean aiReviewDefault = true;

    @Column(name = "monthly_ai_budget_usd")
    private Double monthlyAiBudgetUsd = 250.0;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    public static OrganizationSettings create(String name, String contactEmail) {
        OrganizationSettings settings = new OrganizationSettings();
        settings.id = UUID.randomUUID();
        settings.name = name;
        settings.contactEmail = contactEmail;
        settings.updatedAt = Instant.now();
        return settings;
    }

    public void apply(String name, String logoUrl, String contactEmail) {
        if (name != null && !name.isBlank()) {
            this.name = name;
        }
        this.logoUrl = logoUrl;
        this.contactEmail = contactEmail;
        this.updatedAt = Instant.now();
    }

    public void applyPolicies(Integer idleTimeoutMinutes, Integer minPasswordLength,
                              Integer defaultPassThreshold, Integer defaultBlockThreshold,
                              Boolean aiReviewDefault, Double monthlyAiBudgetUsd) {
        if (idleTimeoutMinutes != null) {
            this.idleTimeoutMinutes = Math.min(120, Math.max(15, idleTimeoutMinutes));
        }
        if (minPasswordLength != null) {
            this.minPasswordLength = Math.min(64, Math.max(8, minPasswordLength));
        }
        if (defaultPassThreshold != null) {
            this.defaultPassThreshold = defaultPassThreshold;
        }
        if (defaultBlockThreshold != null) {
            this.defaultBlockThreshold = defaultBlockThreshold;
        }
        if (aiReviewDefault != null) {
            this.aiReviewDefault = aiReviewDefault;
        }
        if (monthlyAiBudgetUsd != null) {
            this.monthlyAiBudgetUsd = monthlyAiBudgetUsd;
        }
        this.updatedAt = Instant.now();
    }

    public UUID getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getLogoUrl() {
        return logoUrl;
    }

    public String getContactEmail() {
        return contactEmail;
    }

    public int getIdleTimeoutMinutes() {
        return idleTimeoutMinutes;
    }

    public int getMinPasswordLength() {
        return minPasswordLength;
    }

    public int getDefaultPassThreshold() {
        return defaultPassThreshold;
    }

    public int getDefaultBlockThreshold() {
        return defaultBlockThreshold;
    }

    public boolean isAiReviewDefault() {
        return aiReviewDefault;
    }

    public Double getMonthlyAiBudgetUsd() {
        return monthlyAiBudgetUsd;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
