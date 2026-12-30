-- Air Visitor migration 004: booking records and linked inventory occupancy.
-- Target: MySQL 8.0; local database: airvisitor.
-- Apply after 003_availability_calendar.sql has completed successfully.
-- Date ranges require end_date > start_date. The application must use one
-- agreed overlap convention and lock the represented units before confirmation.

USE airvisitor;

ALTER TABLE property_cancellation_policies
    ADD UNIQUE KEY uq_property_cancellation_policy_id_property (id, property_id);

CREATE TABLE booking_requests (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    traveler_user_id BIGINT UNSIGNED NOT NULL,
    property_id BIGINT UNSIGNED NOT NULL,
    listing_id BIGINT UNSIGNED NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    guest_count SMALLINT UNSIGNED NOT NULL,
    status VARCHAR(16) NOT NULL DEFAULT 'PENDING',
    requested_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    expires_at DATETIME(3) NULL,
    decided_at DATETIME(3) NULL,
    decided_by_user_id BIGINT UNSIGNED NULL,
    booking_id BIGINT UNSIGNED NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_booking_requests_booking (booking_id),
    KEY ix_booking_requests_traveler_status (traveler_user_id, status, requested_at),
    KEY ix_booking_requests_listing_dates (listing_id, status, start_date, end_date),
    KEY ix_booking_requests_host_queue (property_id, status, requested_at),
    CONSTRAINT chk_booking_requests_dates CHECK (end_date > start_date),
    CONSTRAINT chk_booking_requests_guests CHECK (guest_count > 0),
    CONSTRAINT chk_booking_requests_status
        CHECK (status IN ('PENDING', 'APPROVED', 'DECLINED', 'CANCELLED', 'EXPIRED')),
    CONSTRAINT fk_booking_requests_traveler FOREIGN KEY (traveler_user_id)
        REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_booking_requests_listing_property FOREIGN KEY (listing_id, property_id)
        REFERENCES listings (id, property_id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_booking_requests_decider FOREIGN KEY (decided_by_user_id)
        REFERENCES users (id) ON DELETE SET NULL ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE bookings (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    traveler_user_id BIGINT UNSIGNED NOT NULL,
    property_id BIGINT UNSIGNED NOT NULL,
    listing_id BIGINT UNSIGNED NOT NULL,
    booking_source VARCHAR(20) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'AWAITING_PAYMENT',
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    guest_count SMALLINT UNSIGNED NOT NULL,
    currency CHAR(3) NOT NULL,
    subtotal DECIMAL(12,2) NOT NULL,
    total DECIMAL(12,2) NOT NULL,
    cancellation_policy_id BIGINT UNSIGNED NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    confirmed_at DATETIME(3) NULL,
    cancelled_at DATETIME(3) NULL,
    completed_at DATETIME(3) NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_bookings_id_property (id, property_id),
    UNIQUE KEY uq_bookings_id_property_listing (id, property_id, listing_id),
    KEY ix_bookings_traveler_status_dates (traveler_user_id, status, start_date, end_date),
    KEY ix_bookings_listing_status_dates (listing_id, status, start_date, end_date),
    KEY ix_bookings_property_status_dates (property_id, status, start_date, end_date),
    CONSTRAINT chk_bookings_source CHECK (booking_source IN ('REQUEST_TO_BOOK', 'INSTANT_BOOK')),
    CONSTRAINT chk_bookings_status
        CHECK (status IN ('AWAITING_PAYMENT', 'CONFIRMED', 'CANCELLED', 'COMPLETED', 'PAYMENT_FAILED')),
    CONSTRAINT chk_bookings_dates CHECK (end_date > start_date),
    CONSTRAINT chk_bookings_guests CHECK (guest_count > 0),
    CONSTRAINT chk_bookings_currency CHECK (currency IN ('USD', 'EUR')),
    CONSTRAINT chk_bookings_amounts CHECK (subtotal >= 0 AND total >= 0),
    CONSTRAINT fk_bookings_traveler FOREIGN KEY (traveler_user_id)
        REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_bookings_listing_property FOREIGN KEY (listing_id, property_id)
        REFERENCES listings (id, property_id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_bookings_policy FOREIGN KEY (cancellation_policy_id, property_id)
        REFERENCES property_cancellation_policies (id, property_id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

ALTER TABLE booking_requests
    ADD CONSTRAINT fk_booking_requests_booking FOREIGN KEY (booking_id)
        REFERENCES bookings (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE TABLE booking_units (
    booking_id BIGINT UNSIGNED NOT NULL,
    property_id BIGINT UNSIGNED NOT NULL,
    listing_id BIGINT UNSIGNED NOT NULL,
    unit_id BIGINT UNSIGNED NOT NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (booking_id, unit_id),
    KEY ix_booking_units_unit_booking (unit_id, booking_id),
    CONSTRAINT fk_booking_units_booking_scope FOREIGN KEY (booking_id, property_id, listing_id)
        REFERENCES bookings (id, property_id, listing_id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_booking_units_listing_inventory FOREIGN KEY (listing_id, unit_id)
        REFERENCES listing_units (listing_id, unit_id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_booking_units_unit_property FOREIGN KEY (unit_id, property_id)
        REFERENCES units (id, property_id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE booking_price_lines (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    booking_id BIGINT UNSIGNED NOT NULL,
    line_kind VARCHAR(32) NOT NULL,
    label_snapshot VARCHAR(160) NOT NULL,
    amount DECIMAL(12,2) NOT NULL,
    currency CHAR(3) NOT NULL,
    display_order SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    KEY ix_booking_price_lines_order (booking_id, display_order, id),
    CONSTRAINT chk_booking_price_line_kind
        CHECK (line_kind IN ('NIGHTLY_RATE', 'DISCOUNT', 'FEE', 'TAX', 'OTHER')),
    CONSTRAINT chk_booking_price_line_amount CHECK (amount >= 0),
    CONSTRAINT chk_booking_price_line_currency CHECK (currency IN ('USD', 'EUR')),
    CONSTRAINT fk_booking_price_lines_booking FOREIGN KEY (booking_id)
        REFERENCES bookings (id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE checkout_holds (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    traveler_user_id BIGINT UNSIGNED NOT NULL,
    property_id BIGINT UNSIGNED NOT NULL,
    listing_id BIGINT UNSIGNED NOT NULL,
    status VARCHAR(16) NOT NULL DEFAULT 'ACTIVE',
    idempotency_key VARCHAR(128) NULL,
    expires_at DATETIME(3) NOT NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    consumed_at DATETIME(3) NULL,
    released_at DATETIME(3) NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_checkout_holds_idempotency (idempotency_key),
    UNIQUE KEY uq_checkout_holds_id_property (id, property_id),
    UNIQUE KEY uq_checkout_holds_id_property_listing (id, property_id, listing_id),
    KEY ix_checkout_holds_active_expiry (status, expires_at),
    KEY ix_checkout_holds_listing_status (listing_id, status, expires_at),
    CONSTRAINT chk_checkout_holds_status
        CHECK (status IN ('ACTIVE', 'CONSUMED', 'RELEASED', 'EXPIRED')),
    CONSTRAINT chk_checkout_holds_expiry CHECK (expires_at > created_at),
    CONSTRAINT fk_checkout_holds_traveler FOREIGN KEY (traveler_user_id)
        REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_checkout_holds_listing_property FOREIGN KEY (listing_id, property_id)
        REFERENCES listings (id, property_id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE checkout_hold_units (
    checkout_hold_id BIGINT UNSIGNED NOT NULL,
    property_id BIGINT UNSIGNED NOT NULL,
    listing_id BIGINT UNSIGNED NOT NULL,
    unit_id BIGINT UNSIGNED NOT NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (checkout_hold_id, unit_id),
    KEY ix_checkout_hold_units_unit_hold (unit_id, checkout_hold_id),
    CONSTRAINT fk_checkout_hold_units_hold_scope FOREIGN KEY (checkout_hold_id, property_id, listing_id)
        REFERENCES checkout_holds (id, property_id, listing_id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_checkout_hold_units_listing_inventory FOREIGN KEY (listing_id, unit_id)
        REFERENCES listing_units (listing_id, unit_id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_checkout_hold_units_unit_property FOREIGN KEY (unit_id, property_id)
        REFERENCES units (id, property_id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE booking_cancellations (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    booking_id BIGINT UNSIGNED NOT NULL,
    property_id BIGINT UNSIGNED NOT NULL,
    requested_by_user_id BIGINT UNSIGNED NOT NULL,
    policy_version_id BIGINT UNSIGNED NULL,
    decision_status VARCHAR(16) NOT NULL DEFAULT 'PENDING',
    refund_amount DECIMAL(12,2) NULL,
    currency CHAR(3) NOT NULL,
    reason VARCHAR(500) NULL,
    requested_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    resolved_at DATETIME(3) NULL,
    PRIMARY KEY (id),
    KEY ix_booking_cancellations_booking_time (booking_id, requested_at),
    KEY ix_booking_cancellations_queue (decision_status, requested_at),
    CONSTRAINT chk_booking_cancellation_decision
        CHECK (decision_status IN ('PENDING', 'APPROVED', 'DECLINED', 'COMPLETED')),
    CONSTRAINT chk_booking_cancellation_refund
        CHECK (refund_amount IS NULL OR refund_amount >= 0),
    CONSTRAINT chk_booking_cancellation_currency CHECK (currency IN ('USD', 'EUR')),
    CONSTRAINT fk_booking_cancellations_booking FOREIGN KEY (booking_id, property_id)
        REFERENCES bookings (id, property_id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_booking_cancellations_requester FOREIGN KEY (requested_by_user_id)
        REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_booking_cancellations_policy FOREIGN KEY (policy_version_id, property_id)
        REFERENCES property_cancellation_policies (id, property_id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

INSERT INTO schema_migrations (version) VALUES ('004_booking_inventory');
