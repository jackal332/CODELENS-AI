CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE teams (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name            VARCHAR(120) NOT NULL UNIQUE,
    description     VARCHAR(512),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE users (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email                   VARCHAR(255) NOT NULL UNIQUE,
    password_hash           VARCHAR(255),
    display_name            VARCHAR(120) NOT NULL,
    avatar_url              VARCHAR(512),
    role                    VARCHAR(32) NOT NULL,
    team_id                 UUID REFERENCES teams (id),
    github_provider_id      VARCHAR(64) UNIQUE,
    failed_login_attempts   INTEGER NOT NULL DEFAULT 0,
    locked_until            TIMESTAMPTZ,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT users_role_chk CHECK (role IN ('ADMIN', 'TEAM_LEAD', 'DEVELOPER'))
);

CREATE TABLE team_members (
    team_id     UUID NOT NULL REFERENCES teams (id) ON DELETE CASCADE,
    user_id     UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    PRIMARY KEY (team_id, user_id)
);

CREATE TABLE refresh_tokens (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    token_hash      VARCHAR(64) NOT NULL UNIQUE,
    family_id       UUID NOT NULL,
    expires_at      TIMESTAMPTZ NOT NULL,
    revoked         BOOLEAN NOT NULL DEFAULT FALSE,
    replaced_by     UUID,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_refresh_tokens_user ON refresh_tokens (user_id);
CREATE INDEX idx_refresh_tokens_family ON refresh_tokens (family_id);

CREATE TABLE repositories (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    team_id                     UUID NOT NULL REFERENCES teams (id),
    github_repo_id              BIGINT,
    full_name                   VARCHAR(255) NOT NULL UNIQUE,
    html_url                    VARCHAR(512),
    webhook_secret_encrypted    TEXT,
    access_token_encrypted      TEXT,
    refresh_token_encrypted     TEXT,
    connected                   BOOLEAN NOT NULL DEFAULT TRUE,
    ai_review_enabled           BOOLEAN NOT NULL DEFAULT TRUE,
    static_analysis_enabled     BOOLEAN NOT NULL DEFAULT TRUE,
    pass_threshold              INTEGER NOT NULL DEFAULT 80,
    block_threshold             INTEGER NOT NULL DEFAULT 50,
    confidence_threshold        NUMERIC(3,2) NOT NULL DEFAULT 0.60,
    comment_severity_threshold  VARCHAR(16) NOT NULL DEFAULT 'MEDIUM',
    excluded_paths              JSONB NOT NULL DEFAULT '[]'::jsonb,
    analysis_config             JSONB NOT NULL DEFAULT '{}'::jsonb,
    disconnected_at             TIMESTAMPTZ,
    created_at                  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at                  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE oauth_connections (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id                     UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    repository_id               UUID REFERENCES repositories (id) ON DELETE CASCADE,
    provider                    VARCHAR(32) NOT NULL,
    grant_type                  VARCHAR(32) NOT NULL,
    access_token_encrypted      TEXT NOT NULL,
    refresh_token_encrypted     TEXT,
    scopes                      VARCHAR(512),
    created_at                  TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT oauth_grant_chk CHECK (grant_type IN ('LOGIN', 'AUTHORIZE'))
);

CREATE TABLE webhook_events (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    github_delivery_id      VARCHAR(128) UNIQUE,
    event_type              VARCHAR(64) NOT NULL,
    action                  VARCHAR(64),
    repository_full_name    VARCHAR(255),
    raw_payload             JSONB NOT NULL,
    signature_valid         BOOLEAN NOT NULL,
    processing_status       VARCHAR(32) NOT NULL,
    error_message           TEXT,
    received_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
    processed_at            TIMESTAMPTZ,
    CONSTRAINT webhook_status_chk CHECK (processing_status IN ('STORED', 'QUEUED', 'PROCESSED', 'IGNORED', 'FAILED', 'REJECTED'))
);

CREATE INDEX idx_webhook_events_received ON webhook_events (received_at);

CREATE TABLE pull_requests (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    repository_id       UUID NOT NULL REFERENCES repositories (id) ON DELETE CASCADE,
    github_pr_id        BIGINT,
    number              INTEGER NOT NULL,
    title               VARCHAR(512) NOT NULL,
    description         TEXT,
    author_login        VARCHAR(128),
    state               VARCHAR(16) NOT NULL,
    head_sha            VARCHAR(64),
    base_sha            VARCHAR(64),
    html_url            VARCHAR(512),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (repository_id, number),
    CONSTRAINT pr_state_chk CHECK (state IN ('OPEN', 'CLOSED', 'MERGED'))
);

CREATE TABLE reviews (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pull_request_id         UUID NOT NULL REFERENCES pull_requests (id) ON DELETE CASCADE,
    commit_sha              VARCHAR(64) NOT NULL,
    status                  VARCHAR(32) NOT NULL,
    quality_score           INTEGER,
    gate_result             VARCHAR(16),
    static_status           VARCHAR(32),
    ai_status               VARCHAR(32),
    coverage_notes          TEXT,
    partial_ai              BOOLEAN NOT NULL DEFAULT FALSE,
    error_message           TEXT,
    github_summary_comment_id BIGINT,
    github_check_run_id     BIGINT,
    started_at              TIMESTAMPTZ,
    completed_at            TIMESTAMPTZ,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT review_status_chk CHECK (status IN ('QUEUED', 'RUNNING', 'COMPLETED', 'FAILED', 'CANCELLED')),
    CONSTRAINT review_gate_chk CHECK (gate_result IS NULL OR gate_result IN ('PASS', 'WARN', 'BLOCK'))
);

CREATE INDEX idx_reviews_pr ON reviews (pull_request_id);

CREATE TABLE findings (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    review_id           UUID NOT NULL REFERENCES reviews (id) ON DELETE CASCADE,
    category            VARCHAR(32) NOT NULL,
    severity            VARCHAR(16) NOT NULL,
    file_path           VARCHAR(1024) NOT NULL,
    line_start          INTEGER NOT NULL,
    line_end            INTEGER NOT NULL,
    message             TEXT NOT NULL,
    suggested_fix       TEXT,
    confidence          NUMERIC(4,3),
    source              VARCHAR(16) NOT NULL,
    sources             JSONB NOT NULL DEFAULT '[]'::jsonb,
    rule_id             VARCHAR(128),
    status              VARCHAR(32) NOT NULL DEFAULT 'OPEN',
    excluded_from_score BOOLEAN NOT NULL DEFAULT FALSE,
    github_comment_id   BIGINT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT finding_category_chk CHECK (category IN ('BUG', 'SECURITY', 'PERFORMANCE', 'STYLE', 'MAINTAINABILITY')),
    CONSTRAINT finding_severity_chk CHECK (severity IN ('CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFO')),
    CONSTRAINT finding_source_chk CHECK (source IN ('STATIC', 'AI', 'MERGED')),
    CONSTRAINT finding_status_chk CHECK (status IN ('OPEN', 'ACCEPTED', 'DISMISSED', 'FALSE_POSITIVE', 'RESOLVED'))
);

CREATE INDEX idx_findings_review ON findings (review_id);

CREATE TABLE feedback_actions (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    finding_id  UUID NOT NULL REFERENCES findings (id) ON DELETE CASCADE,
    user_id     UUID NOT NULL REFERENCES users (id),
    action      VARCHAR(32) NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT feedback_action_chk CHECK (action IN ('ACCEPT', 'DISMISS', 'FALSE_POSITIVE'))
);

CREATE TABLE notifications (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    title       VARCHAR(255) NOT NULL,
    body        TEXT NOT NULL,
    read        BOOLEAN NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE audit_logs (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id        UUID REFERENCES users (id),
    action          VARCHAR(128) NOT NULL,
    entity_type     VARCHAR(64) NOT NULL,
    entity_id       VARCHAR(64),
    details         JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_audit_logs_created ON audit_logs (created_at);
CREATE INDEX idx_audit_logs_actor ON audit_logs (actor_id);

CREATE TABLE login_attempts (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email       VARCHAR(255) NOT NULL,
    success     BOOLEAN NOT NULL,
    ip_address  VARCHAR(64),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
