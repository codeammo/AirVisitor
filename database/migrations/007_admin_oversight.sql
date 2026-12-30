-- Air Visitor migration 007: reports, disputes, moderation, and audit events.
-- Target: MySQL 8.0; local database: airvisitor.
-- Apply after 006_traveler_activity.sql has completed successfully.
-- Report formats, dispute transitions, and audit retention remain Product decisions.
-- Never write raw KYC evidence, credentials, or full payment payloads to audit data.

USE airvisitor;

CREATE TABLE listing_reports (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    listing_id BIGINT UNSIGNED NOT NULL,
    reporter_user_id BIGINT UNSIGNED NOT NULL,
    reason_code VARCHAR(48) NOT NULL,
    details VARCHAR(2000) NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'OPEN',
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    resolved_at DATETIME(3) NULL,
    resolved_by_user_id BIGINT UNSIGNED NULL,
    resolution_note VARCHAR(1000) NULL,
    PRIMARY KEY (id),
    KEY ix_listing_reports_queue (status, created_at),
    KEY ix_listing_reports_listing (listing_id, status, created_at),
    KEY ix_listing_reports_reporter (reporter_user_id, created_at),
    CONSTRAINT fk_listing_reports_listing FOREIGN KEY (listing_id)
        REFERENCES listings (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_listing_reports_reporter FOREIGN KEY (reporter_user_id)
        REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_listing_reports_resolver FOREIGN KEY (resolved_by_user_id)
        REFERENCES users (id) ON DELETE SET NULL ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE disputes (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    booking_id BIGINT UNSIGNED NULL,
    opened_by_user_id BIGINT UNSIGNED NOT NULL,
    category_code VARCHAR(48) NOT NULL,
    description TEXT NOT NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'OPEN',
    assigned_admin_user_id BIGINT UNSIGNED NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    resolved_at DATETIME(3) NULL,
    PRIMARY KEY (id),
    KEY ix_disputes_queue (status, created_at),
    KEY ix_disputes_assignee (assigned_admin_user_id, status, created_at),
    KEY ix_disputes_booking (booking_id, created_at),
    KEY ix_disputes_opener (opened_by_user_id, created_at),
    CONSTRAINT chk_disputes_description CHECK (CHAR_LENGTH(TRIM(description)) > 0),
    CONSTRAINT fk_disputes_booking FOREIGN KEY (booking_id)
        REFERENCES bookings (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_disputes_opener FOREIGN KEY (opened_by_user_id)
        REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_disputes_assigned_admin FOREIGN KEY (assigned_admin_user_id)
        REFERENCES users (id) ON DELETE SET NULL ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE dispute_updates (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    dispute_id BIGINT UNSIGNED NOT NULL,
    author_user_id BIGINT UNSIGNED NOT NULL,
    body TEXT NOT NULL,
    visibility VARCHAR(24) NOT NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    KEY ix_dispute_updates_history (dispute_id, created_at, id),
    KEY ix_dispute_updates_author (author_user_id, created_at),
    CONSTRAINT chk_dispute_updates_body CHECK (CHAR_LENGTH(TRIM(body)) > 0),
    CONSTRAINT fk_dispute_updates_dispute FOREIGN KEY (dispute_id)
        REFERENCES disputes (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_dispute_updates_author FOREIGN KEY (author_user_id)
        REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE moderation_actions (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    admin_user_id BIGINT UNSIGNED NOT NULL,
    target_kind VARCHAR(32) NOT NULL,
    target_id BIGINT UNSIGNED NOT NULL,
    action_kind VARCHAR(48) NOT NULL,
    reason VARCHAR(2000) NOT NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    reversed_at DATETIME(3) NULL,
    reversed_by_user_id BIGINT UNSIGNED NULL,
    reversal_reason VARCHAR(1000) NULL,
    PRIMARY KEY (id),
    KEY ix_moderation_actions_target (target_kind, target_id, created_at),
    KEY ix_moderation_actions_admin (admin_user_id, created_at),
    CONSTRAINT chk_moderation_action_reason CHECK (CHAR_LENGTH(TRIM(reason)) > 0),
    CONSTRAINT fk_moderation_actions_admin FOREIGN KEY (admin_user_id)
        REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_moderation_actions_reversed_by FOREIGN KEY (reversed_by_user_id)
        REFERENCES users (id) ON DELETE SET NULL ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Treat this table as append-only at the service/database permission layer.
-- change_summary must contain safe metadata, not secrets or sensitive evidence.
CREATE TABLE audit_events (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    actor_user_id BIGINT UNSIGNED NULL,
    action_kind VARCHAR(64) NOT NULL,
    target_kind VARCHAR(32) NULL,
    target_id BIGINT UNSIGNED NULL,
    change_summary JSON NULL,
    request_reference VARCHAR(128) NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    KEY ix_audit_events_actor_time (actor_user_id, created_at),
    KEY ix_audit_events_target_time (target_kind, target_id, created_at),
    KEY ix_audit_events_action_time (action_kind, created_at),
    KEY ix_audit_events_request_reference (request_reference),
    CONSTRAINT fk_audit_events_actor FOREIGN KEY (actor_user_id)
        REFERENCES users (id) ON DELETE SET NULL ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

INSERT INTO schema_migrations (version) VALUES ('007_admin_oversight');
