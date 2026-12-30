-- Air Visitor migration 001: identity and access foundation.
-- Target: MySQL 8.0; local database: airvisitor.
-- Run only against the new, empty airvisitor database.
-- Property-scoped grants and co-host invitations are deferred to migration 002,
-- because they reference properties created there.

USE airvisitor;

CREATE TABLE users (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    name VARCHAR(120) NOT NULL,
    email_normalized VARCHAR(254) NOT NULL,
    phone_normalized VARCHAR(24) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    account_status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    -- Nullable keyed HMAC of a verified identity, never the raw document number.
    -- Do not populate until the identity matching, key rotation, access, and
    -- retention policy has been reviewed under SRS D-08 and D-06.
    verified_person_match_key BINARY(32) NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
        ON UPDATE CURRENT_TIMESTAMP(3),
    deactivated_at DATETIME(3) NULL,
    PRIMARY KEY (id),
    CONSTRAINT uq_users_email_normalized UNIQUE (email_normalized),
    CONSTRAINT uq_users_phone_normalized UNIQUE (phone_normalized),
    CONSTRAINT uq_users_verified_person_match_key UNIQUE (verified_person_match_key),
    CONSTRAINT chk_users_account_status
        CHECK (account_status IN ('ACTIVE', 'SUSPENDED', 'DEACTIVATED'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE roles (
    id SMALLINT UNSIGNED NOT NULL AUTO_INCREMENT,
    code VARCHAR(32) NOT NULL,
    display_name VARCHAR(64) NOT NULL,
    description VARCHAR(255) NULL,
    PRIMARY KEY (id),
    CONSTRAINT uq_roles_code UNIQUE (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE user_roles (
    user_id BIGINT UNSIGNED NOT NULL,
    role_id SMALLINT UNSIGNED NOT NULL,
    granted_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    granted_by_user_id BIGINT UNSIGNED NULL,
    PRIMARY KEY (user_id, role_id),
    KEY ix_user_roles_role_user (role_id, user_id),
    CONSTRAINT fk_user_roles_user FOREIGN KEY (user_id)
        REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_user_roles_role FOREIGN KEY (role_id)
        REFERENCES roles (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_user_roles_granted_by FOREIGN KEY (granted_by_user_id)
        REFERENCES users (id) ON DELETE SET NULL ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE auth_sessions (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id BIGINT UNSIGNED NOT NULL,
    session_token_hash BINARY(32) NOT NULL,
    active_role_id SMALLINT UNSIGNED NULL,
    issued_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    last_seen_at DATETIME(3) NULL,
    expires_at DATETIME(3) NOT NULL,
    revoked_at DATETIME(3) NULL,
    PRIMARY KEY (id),
    CONSTRAINT uq_auth_sessions_token_hash UNIQUE (session_token_hash),
    KEY ix_auth_sessions_user_expiry (user_id, revoked_at, expires_at),
    CONSTRAINT fk_auth_sessions_user FOREIGN KEY (user_id)
        REFERENCES users (id) ON DELETE CASCADE ON UPDATE RESTRICT,
    CONSTRAINT fk_auth_sessions_active_role FOREIGN KEY (active_role_id)
        REFERENCES roles (id) ON DELETE SET NULL ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE account_deletion_requests (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id BIGINT UNSIGNED NOT NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'REQUESTED',
    requested_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    reviewed_at DATETIME(3) NULL,
    reviewed_by_user_id BIGINT UNSIGNED NULL,
    resolution_note VARCHAR(500) NULL,
    PRIMARY KEY (id),
    KEY ix_deletion_requests_user_status (user_id, status, requested_at),
    KEY ix_deletion_requests_review_queue (status, requested_at),
    CONSTRAINT fk_deletion_requests_user FOREIGN KEY (user_id)
        REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_deletion_requests_reviewer FOREIGN KEY (reviewed_by_user_id)
        REFERENCES users (id) ON DELETE SET NULL ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE verification_submissions (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id BIGINT UNSIGNED NOT NULL,
    document_kind VARCHAR(16) NOT NULL,
    provider_code VARCHAR(32) NULL,
    provider_case_reference VARCHAR(191) NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'SUBMITTED',
    automated_result_summary VARCHAR(500) NULL,
    submitted_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    decided_at DATETIME(3) NULL,
    reviewer_user_id BIGINT UNSIGNED NULL,
    decision_reason VARCHAR(500) NULL,
    PRIMARY KEY (id),
    KEY ix_verification_user_status_time (user_id, status, submitted_at),
    KEY ix_verification_review_queue (status, submitted_at),
    UNIQUE KEY uq_verification_provider_case (provider_code, provider_case_reference),
    CONSTRAINT chk_verification_document_kind
        CHECK (document_kind IN ('NIC', 'PASSPORT')),
    CONSTRAINT fk_verification_user FOREIGN KEY (user_id)
        REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_verification_reviewer FOREIGN KEY (reviewer_user_id)
        REFERENCES users (id) ON DELETE SET NULL ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE verification_evidence (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    submission_id BIGINT UNSIGNED NOT NULL,
    evidence_kind VARCHAR(32) NOT NULL,
    protected_storage_reference VARCHAR(512) NOT NULL,
    content_type VARCHAR(100) NOT NULL,
    size_bytes BIGINT UNSIGNED NOT NULL,
    encryption_key_version VARCHAR(64) NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    retention_until DATETIME(3) NULL,
    PRIMARY KEY (id),
    KEY ix_verification_evidence_submission (submission_id, created_at),
    CONSTRAINT fk_verification_evidence_submission FOREIGN KEY (submission_id)
        REFERENCES verification_submissions (id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

INSERT INTO roles (code, display_name, description) VALUES
    ('TRAVELER', 'Traveler', 'Searches for stays and manages bookings.'),
    ('HOST', 'Host', 'Manages properties, listings, bookings, and payouts.'),
    ('CO_HOST', 'Co-host', 'Uses property-scoped permissions granted by a host.'),
    ('ADMIN', 'Administrator', 'Performs authorized platform oversight.')
AS new_role
ON DUPLICATE KEY UPDATE
    display_name = new_role.display_name,
    description = new_role.description;
