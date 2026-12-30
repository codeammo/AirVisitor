-- Air Visitor migration 002: properties, listings, and linked inventory.
-- Target: MySQL 8.0; local database: airvisitor.
-- Apply after 001_identity_access.sql has completed successfully.
-- Photo bytes remain in file/object storage; only storage references are stored here.

USE airvisitor;

CREATE TABLE IF NOT EXISTS schema_migrations (
    version VARCHAR(64) NOT NULL,
    applied_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (version)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Migration 001 was applied before the migration ledger was introduced.
INSERT IGNORE INTO schema_migrations (version) VALUES ('001_identity_access');

CREATE TABLE properties (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    owner_user_id BIGINT UNSIGNED NOT NULL,
    name VARCHAR(160) NOT NULL,
    property_type VARCHAR(48) NOT NULL,
    address_line_1 VARCHAR(190) NOT NULL,
    address_line_2 VARCHAR(190) NULL,
    town VARCHAR(100) NOT NULL,
    district_code VARCHAR(32) NOT NULL,
    postal_code VARCHAR(24) NULL,
    latitude DECIMAL(9,6) NULL,
    longitude DECIMAL(9,6) NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
        ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    UNIQUE KEY uq_properties_id_owner (id, owner_user_id),
    KEY ix_properties_owner_district (owner_user_id, district_code),
    KEY ix_properties_district_town (district_code, town),
    CONSTRAINT chk_properties_district
        CHECK (district_code IN ('GALLE', 'MATARA', 'HAMBANTOTA')),
    CONSTRAINT chk_properties_latitude
        CHECK (latitude IS NULL OR latitude BETWEEN -90 AND 90),
    CONSTRAINT chk_properties_longitude
        CHECK (longitude IS NULL OR longitude BETWEEN -180 AND 180),
    CONSTRAINT fk_properties_owner FOREIGN KEY (owner_user_id)
        REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE units (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    property_id BIGINT UNSIGNED NOT NULL,
    name VARCHAR(120) NOT NULL,
    unit_kind VARCHAR(24) NOT NULL,
    guest_capacity SMALLINT UNSIGNED NOT NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
        ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    UNIQUE KEY uq_units_id_property (id, property_id),
    KEY ix_units_property_active (property_id, is_active),
    CONSTRAINT chk_units_kind CHECK (unit_kind IN ('PRIVATE_ROOM', 'SHARED_ROOM')),
    CONSTRAINT chk_units_capacity CHECK (guest_capacity > 0),
    CONSTRAINT chk_units_active CHECK (is_active IN (0, 1)),
    CONSTRAINT fk_units_property FOREIGN KEY (property_id)
        REFERENCES properties (id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE listings (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    property_id BIGINT UNSIGNED NOT NULL,
    listing_kind VARCHAR(24) NOT NULL,
    title VARCHAR(160) NOT NULL,
    description TEXT NOT NULL,
    guest_capacity SMALLINT UNSIGNED NOT NULL,
    base_rate DECIMAL(12,2) NOT NULL,
    currency CHAR(3) NOT NULL,
    publication_status VARCHAR(24) NOT NULL DEFAULT 'DRAFT',
    published_at DATETIME(3) NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
        ON UPDATE CURRENT_TIMESTAMP(3),
    entire_property_slot TINYINT GENERATED ALWAYS AS
        (CASE WHEN listing_kind = 'ENTIRE_PROPERTY' THEN 1 ELSE NULL END) STORED,
    PRIMARY KEY (id),
    UNIQUE KEY uq_listings_id_property (id, property_id),
    UNIQUE KEY uq_listings_one_entire_property (property_id, entire_property_slot),
    KEY ix_listings_property_status (property_id, publication_status),
    KEY ix_listings_kind_status (listing_kind, publication_status),
    CONSTRAINT chk_listings_kind
        CHECK (listing_kind IN ('ENTIRE_PROPERTY', 'PRIVATE_ROOM', 'SHARED_ROOM')),
    CONSTRAINT chk_listings_status
        CHECK (publication_status IN ('DRAFT', 'PUBLISHED', 'HIDDEN', 'ARCHIVED')),
    CONSTRAINT chk_listings_capacity CHECK (guest_capacity > 0),
    CONSTRAINT chk_listings_rate CHECK (base_rate >= 0),
    CONSTRAINT chk_listings_currency CHECK (currency IN ('USD', 'EUR')),
    CONSTRAINT fk_listings_property FOREIGN KEY (property_id)
        REFERENCES properties (id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE listing_units (
    property_id BIGINT UNSIGNED NOT NULL,
    listing_id BIGINT UNSIGNED NOT NULL,
    unit_id BIGINT UNSIGNED NOT NULL,
    included_capacity SMALLINT UNSIGNED NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (listing_id, unit_id),
    KEY ix_listing_units_unit_property (unit_id, property_id),
    CONSTRAINT chk_listing_units_capacity
        CHECK (included_capacity IS NULL OR included_capacity > 0),
    CONSTRAINT fk_listing_units_listing_property FOREIGN KEY (listing_id, property_id)
        REFERENCES listings (id, property_id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_listing_units_unit_property FOREIGN KEY (unit_id, property_id)
        REFERENCES units (id, property_id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE role_grants (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    property_id BIGINT UNSIGNED NOT NULL,
    user_id BIGINT UNSIGNED NOT NULL,
    permission_code VARCHAR(32) NOT NULL,
    granted_by_user_id BIGINT UNSIGNED NOT NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    revoked_at DATETIME(3) NULL,
    active_slot TINYINT GENERATED ALWAYS AS
        (CASE WHEN revoked_at IS NULL THEN 1 ELSE NULL END) STORED,
    PRIMARY KEY (id),
    UNIQUE KEY uq_role_grants_active (property_id, user_id, permission_code, active_slot),
    KEY ix_role_grants_user_property (user_id, property_id, revoked_at),
    CONSTRAINT chk_role_grants_permission CHECK
        (permission_code IN ('FULL_CONTROL', 'MESSAGING', 'BLOCK_CALENDAR', 'HANDLE_BOOKINGS')),
    CONSTRAINT fk_role_grants_property FOREIGN KEY (property_id)
        REFERENCES properties (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_role_grants_user FOREIGN KEY (user_id)
        REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_role_grants_granted_by FOREIGN KEY (granted_by_user_id)
        REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE cohost_invitations (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    property_id BIGINT UNSIGNED NOT NULL,
    sender_user_id BIGINT UNSIGNED NOT NULL,
    recipient_user_id BIGINT UNSIGNED NULL,
    recipient_email_normalized VARCHAR(254) NOT NULL,
    permission_codes JSON NOT NULL,
    status VARCHAR(16) NOT NULL DEFAULT 'PENDING',
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    responded_at DATETIME(3) NULL,
    revoked_at DATETIME(3) NULL,
    active_slot TINYINT GENERATED ALWAYS AS
        (CASE WHEN status IN ('PENDING', 'ACCEPTED') THEN 1 ELSE NULL END) STORED,
    PRIMARY KEY (id),
    UNIQUE KEY uq_cohost_invitations_active (property_id, recipient_email_normalized, active_slot),
    KEY ix_cohost_invitations_recipient (recipient_email_normalized, status, created_at),
    KEY ix_cohost_invitations_property (property_id, status, created_at),
    CONSTRAINT chk_cohost_invitation_status
        CHECK (status IN ('PENDING', 'ACCEPTED', 'DECLINED', 'REVOKED')),
    CONSTRAINT chk_cohost_invitation_permissions
        CHECK (JSON_TYPE(permission_codes) = 'ARRAY'),
    CONSTRAINT fk_cohost_invitations_property FOREIGN KEY (property_id)
        REFERENCES properties (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_cohost_invitations_sender FOREIGN KEY (sender_user_id)
        REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_cohost_invitations_recipient FOREIGN KEY (recipient_user_id)
        REFERENCES users (id) ON DELETE SET NULL ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE listing_photos (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    listing_id BIGINT UNSIGNED NOT NULL,
    storage_reference VARCHAR(512) NOT NULL,
    caption VARCHAR(180) NULL,
    display_order SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    is_cover TINYINT(1) NOT NULL DEFAULT 0,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    cover_slot TINYINT GENERATED ALWAYS AS (CASE WHEN is_cover = 1 THEN 1 ELSE NULL END) STORED,
    PRIMARY KEY (id),
    UNIQUE KEY uq_listing_photos_cover (listing_id, cover_slot),
    KEY ix_listing_photos_order (listing_id, display_order, id),
    CONSTRAINT chk_listing_photos_cover CHECK (is_cover IN (0, 1)),
    CONSTRAINT fk_listing_photos_listing FOREIGN KEY (listing_id)
        REFERENCES listings (id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Optional room/space gallery used by the host listing flow and traveler detail view.
CREATE TABLE property_space_photos (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    property_id BIGINT UNSIGNED NOT NULL,
    space_category VARCHAR(24) NOT NULL,
    storage_reference VARCHAR(512) NOT NULL,
    alt_text VARCHAR(180) NULL,
    display_order SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    KEY ix_property_space_photos_gallery (property_id, space_category, display_order, id),
    CONSTRAINT chk_property_space_photo_category CHECK
        (space_category IN ('BEDROOM', 'KITCHEN', 'BATHROOM', 'LIVING_ROOM', 'GARDEN', 'POOL', 'BALCONY', 'OTHER')),
    CONSTRAINT fk_property_space_photos_property FOREIGN KEY (property_id)
        REFERENCES properties (id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE amenities (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    code VARCHAR(48) NOT NULL,
    name VARCHAR(100) NOT NULL,
    description VARCHAR(255) NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    PRIMARY KEY (id),
    UNIQUE KEY uq_amenities_code (code),
    CONSTRAINT chk_amenities_active CHECK (is_active IN (0, 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE listing_amenities (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    listing_id BIGINT UNSIGNED NOT NULL,
    amenity_id BIGINT UNSIGNED NULL,
    custom_label VARCHAR(100) NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    UNIQUE KEY uq_listing_amenities_catalog (listing_id, amenity_id),
    KEY ix_listing_amenities_amenity (amenity_id, listing_id),
    CONSTRAINT chk_listing_amenities_value CHECK
        ((amenity_id IS NOT NULL AND custom_label IS NULL) OR
         (amenity_id IS NULL AND custom_label IS NOT NULL AND CHAR_LENGTH(TRIM(custom_label)) > 0)),
    CONSTRAINT fk_listing_amenities_listing FOREIGN KEY (listing_id)
        REFERENCES listings (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_listing_amenities_amenity FOREIGN KEY (amenity_id)
        REFERENCES amenities (id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE house_rules (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    listing_id BIGINT UNSIGNED NOT NULL,
    rule_code VARCHAR(48) NULL,
    label VARCHAR(120) NOT NULL,
    details VARCHAR(500) NULL,
    display_order SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    UNIQUE KEY uq_house_rules_listing_code (listing_id, rule_code),
    KEY ix_house_rules_display (listing_id, display_order, id),
    CONSTRAINT fk_house_rules_listing FOREIGN KEY (listing_id)
        REFERENCES listings (id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE property_cancellation_policies (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    property_id BIGINT UNSIGNED NOT NULL,
    version SMALLINT UNSIGNED NOT NULL,
    policy_definition JSON NOT NULL,
    effective_from DATETIME(3) NOT NULL,
    effective_until DATETIME(3) NULL,
    created_by_user_id BIGINT UNSIGNED NOT NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    UNIQUE KEY uq_property_cancellation_policy_version (property_id, version),
    KEY ix_property_cancellation_policy_effective (property_id, effective_from, effective_until),
    CONSTRAINT chk_property_cancellation_policy_version CHECK (version > 0),
    CONSTRAINT chk_property_cancellation_policy_dates
        CHECK (effective_until IS NULL OR effective_until > effective_from),
    CONSTRAINT fk_property_cancellation_policy_property FOREIGN KEY (property_id)
        REFERENCES properties (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_property_cancellation_policy_creator FOREIGN KEY (created_by_user_id)
        REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

INSERT INTO amenities (code, name, description) VALUES
    ('WIFI', 'Wi-Fi', NULL),
    ('AIR_CONDITIONING', 'Air conditioning', NULL),
    ('KITCHEN', 'Kitchen', NULL),
    ('POOL', 'Pool', NULL),
    ('FREE_PARKING', 'Free parking', NULL),
    ('BEACH_ACCESS', 'Beach access', NULL),
    ('GARDEN_TERRACE', 'Garden terrace', NULL),
    ('OCEAN_VIEW', 'Ocean view', NULL),
    ('WORKSPACE', 'Workspace', NULL),
    ('BREAKFAST', 'Breakfast', NULL)
AS new_amenity
ON DUPLICATE KEY UPDATE
    name = new_amenity.name,
    description = new_amenity.description;

INSERT INTO schema_migrations (version) VALUES ('002_property_inventory');
