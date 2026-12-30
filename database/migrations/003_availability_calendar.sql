-- Air Visitor migration 003: internal availability and calendar sync metadata.
-- Target: MySQL 8.0; local database: airvisitor.
-- Apply after 002_property_inventory.sql has completed successfully.
-- Provider credentials/URLs must be held by a protected secret store; this
-- schema stores only a reference to that protected value.

USE airvisitor;

CREATE TABLE availability_blocks (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    listing_id BIGINT UNSIGNED NULL,
    unit_id BIGINT UNSIGNED NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    source_kind VARCHAR(24) NOT NULL,
    status VARCHAR(16) NOT NULL DEFAULT 'ACTIVE',
    source_reference VARCHAR(191) NULL,
    reason VARCHAR(255) NULL,
    created_by_user_id BIGINT UNSIGNED NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
        ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    KEY ix_availability_blocks_listing_range (listing_id, status, start_date, end_date),
    KEY ix_availability_blocks_unit_range (unit_id, status, start_date, end_date),
    KEY ix_availability_blocks_source (source_kind, source_reference),
    CONSTRAINT chk_availability_blocks_one_target CHECK
        ((listing_id IS NOT NULL AND unit_id IS NULL) OR
         (listing_id IS NULL AND unit_id IS NOT NULL)),
    CONSTRAINT chk_availability_blocks_date_range CHECK (end_date > start_date),
    CONSTRAINT chk_availability_blocks_source
        CHECK (source_kind IN ('HOST', 'ADMIN', 'MAINTENANCE')),
    CONSTRAINT chk_availability_blocks_status
        CHECK (status IN ('ACTIVE', 'CANCELLED')),
    CONSTRAINT fk_availability_blocks_listing FOREIGN KEY (listing_id)
        REFERENCES listings (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_availability_blocks_unit FOREIGN KEY (unit_id)
        REFERENCES units (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_availability_blocks_creator FOREIGN KEY (created_by_user_id)
        REFERENCES users (id) ON DELETE SET NULL ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE calendar_connections (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    listing_id BIGINT UNSIGNED NULL,
    unit_id BIGINT UNSIGNED NULL,
    provider_code VARCHAR(24) NOT NULL,
    sync_direction VARCHAR(16) NOT NULL,
    connection_label VARCHAR(120) NULL,
    provider_calendar_reference VARCHAR(255) NULL,
    protected_credential_reference VARCHAR(512) NULL,
    sync_status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    last_synced_at DATETIME(3) NULL,
    last_error_at DATETIME(3) NULL,
    safe_error_summary VARCHAR(500) NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
        ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    KEY ix_calendar_connections_listing (listing_id, provider_code, sync_status),
    KEY ix_calendar_connections_unit (unit_id, provider_code, sync_status),
    KEY ix_calendar_connections_sync_queue (sync_status, last_synced_at),
    CONSTRAINT chk_calendar_connections_one_target CHECK
        ((listing_id IS NOT NULL AND unit_id IS NULL) OR
         (listing_id IS NULL AND unit_id IS NOT NULL)),
    CONSTRAINT chk_calendar_connections_provider
        CHECK (provider_code IN ('ICAL', 'GOOGLE_CALENDAR')),
    CONSTRAINT chk_calendar_connections_direction
        CHECK (sync_direction IN ('IMPORT', 'EXPORT', 'BIDIRECTIONAL')),
    CONSTRAINT chk_calendar_connections_status
        CHECK (sync_status IN ('PENDING', 'CONNECTED', 'SYNCING', 'ERROR', 'PAUSED', 'DISCONNECTED')),
    CONSTRAINT fk_calendar_connections_listing FOREIGN KEY (listing_id)
        REFERENCES listings (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_calendar_connections_unit FOREIGN KEY (unit_id)
        REFERENCES units (id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE external_calendar_events (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    calendar_connection_id BIGINT UNSIGNED NOT NULL,
    provider_event_key VARCHAR(255) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    external_state VARCHAR(16) NOT NULL DEFAULT 'BUSY',
    blocks_availability TINYINT(1) NOT NULL DEFAULT 1,
    last_seen_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    last_synced_at DATETIME(3) NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_external_calendar_event_provider_key (calendar_connection_id, provider_event_key),
    KEY ix_external_calendar_events_range (calendar_connection_id, external_state, start_date, end_date),
    CONSTRAINT chk_external_calendar_event_date_range CHECK (end_date > start_date),
    CONSTRAINT chk_external_calendar_event_state
        CHECK (external_state IN ('BUSY', 'CANCELLED', 'UNKNOWN')),
    CONSTRAINT chk_external_calendar_event_blocks CHECK (blocks_availability IN (0, 1)),
    CONSTRAINT fk_external_calendar_events_connection FOREIGN KEY (calendar_connection_id)
        REFERENCES calendar_connections (id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

INSERT INTO schema_migrations (version) VALUES ('003_availability_calendar');
