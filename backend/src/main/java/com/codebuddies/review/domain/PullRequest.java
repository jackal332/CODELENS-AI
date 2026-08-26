package com.codebuddies.review.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "pull_requests")
public class PullRequest {

    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "repository_id", nullable = false)
    private ConnectedRepository repository;

    @Column(name = "github_pr_id")
    private Long githubPrId;

    @Column(nullable = false)
    private int number;

    @Column(nullable = false)
    private String title;

    @Column(columnDefinition = "text")
    private String description;

    @Column(name = "author_login")
    private String authorLogin;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private PrState state;

    @Column(name = "head_sha")
    private String headSha;

    @Column(name = "base_sha")
    private String baseSha;

    @Column(name = "html_url")
    private String htmlUrl;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    public static PullRequest open(ConnectedRepository repository, int number, Long githubPrId, String title,
                                   String description, String authorLogin, String headSha, String baseSha, String htmlUrl) {
        PullRequest pr = new PullRequest();
        pr.id = UUID.randomUUID();
        pr.repository = repository;
        pr.number = number;
        pr.githubPrId = githubPrId;
        pr.title = title;
        pr.description = description;
        pr.authorLogin = authorLogin;
        pr.state = PrState.OPEN;
        pr.headSha = headSha;
        pr.baseSha = baseSha;
        pr.htmlUrl = htmlUrl;
        pr.createdAt = Instant.now();
        pr.updatedAt = pr.createdAt;
        return pr;
    }

    public void synchronize(String title, String description, String headSha) {
        this.title = title;
        this.description = description;
        this.headSha = headSha;
        this.state = PrState.OPEN;
        this.updatedAt = Instant.now();
    }

    public void close(boolean merged) {
        this.state = merged ? PrState.MERGED : PrState.CLOSED;
        this.updatedAt = Instant.now();
    }

    public UUID getId() {
        return id;
    }

    public ConnectedRepository getRepository() {
        return repository;
    }

    public int getNumber() {
        return number;
    }

    public String getTitle() {
        return title;
    }

    public String getDescription() {
        return description;
    }

    public String getAuthorLogin() {
        return authorLogin;
    }

    public PrState getState() {
        return state;
    }

    public String getHeadSha() {
        return headSha;
    }

    public String getHtmlUrl() {
        return htmlUrl;
    }
}
