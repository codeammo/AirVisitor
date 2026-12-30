-- Air Visitor migration 005: booking transactions, refunds, and payouts.
-- Target: MySQL 8.0; local database: airvisitor.
-- Apply after 004_booking_inventory.sql has completed successfully.
-- Do not store card data, provider credentials, or raw provider payloads here.
-- Provider choice, fees, payout timing, and refund policy remain Product decisions.

USE airvisitor;

ALTER TABLE booking_cancellations
    ADD UNIQUE KEY uq_booking_cancellations_id_booking (id, booking_id);

CREATE TABLE transactions (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    booking_id BIGINT UNSIGNED NOT NULL,
    payer_user_id BIGINT UNSIGNED NOT NULL,
    amount DECIMAL(12,2) NOT NULL,
    currency CHAR(3) NOT NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'PENDING',
    provider_code VARCHAR(48) NOT NULL,
    provider_reference VARCHAR(191) NULL,
    idempotency_key VARCHAR(128) NOT NULL,
    safe_failure_code VARCHAR(80) NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    settled_at DATETIME(3) NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_transactions_id_booking (id, booking_id),
    UNIQUE KEY uq_transactions_provider_reference (provider_code, provider_reference),
    UNIQUE KEY uq_transactions_provider_idempotency (provider_code, idempotency_key),
    KEY ix_transactions_booking_status_time (booking_id, status, created_at),
    KEY ix_transactions_payer_status_time (payer_user_id, status, created_at),
    CONSTRAINT chk_transactions_amount CHECK (amount >= 0),
    CONSTRAINT chk_transactions_currency CHECK (currency IN ('USD', 'EUR')),
    CONSTRAINT chk_transactions_status
        CHECK (status IN ('PENDING', 'SUCCEEDED', 'FAILED', 'VOIDED', 'PARTIALLY_REFUNDED', 'REFUNDED')),
    CONSTRAINT fk_transactions_booking FOREIGN KEY (booking_id)
        REFERENCES bookings (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_transactions_payer FOREIGN KEY (payer_user_id)
        REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE refunds (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    transaction_id BIGINT UNSIGNED NOT NULL,
    booking_id BIGINT UNSIGNED NOT NULL,
    booking_cancellation_id BIGINT UNSIGNED NOT NULL,
    amount DECIMAL(12,2) NOT NULL,
    currency CHAR(3) NOT NULL,
    status VARCHAR(16) NOT NULL DEFAULT 'PENDING',
    provider_code VARCHAR(48) NOT NULL,
    provider_reference VARCHAR(191) NULL,
    idempotency_key VARCHAR(128) NOT NULL,
    safe_failure_code VARCHAR(80) NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    completed_at DATETIME(3) NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_refunds_provider_reference (provider_code, provider_reference),
    UNIQUE KEY uq_refunds_provider_idempotency (provider_code, idempotency_key),
    KEY ix_refunds_transaction_status_time (transaction_id, status, created_at),
    KEY ix_refunds_cancellation (booking_cancellation_id, created_at),
    CONSTRAINT chk_refunds_amount CHECK (amount > 0),
    CONSTRAINT chk_refunds_currency CHECK (currency IN ('USD', 'EUR')),
    CONSTRAINT chk_refunds_status CHECK (status IN ('PENDING', 'SUCCEEDED', 'FAILED', 'CANCELLED')),
    CONSTRAINT fk_refunds_transaction_booking FOREIGN KEY (transaction_id, booking_id)
        REFERENCES transactions (id, booking_id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_refunds_cancellation_booking FOREIGN KEY (booking_cancellation_id, booking_id)
        REFERENCES booking_cancellations (id, booking_id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE payouts (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    booking_id BIGINT UNSIGNED NOT NULL,
    property_id BIGINT UNSIGNED NOT NULL,
    host_user_id BIGINT UNSIGNED NOT NULL,
    gross_amount DECIMAL(12,2) NOT NULL,
    fee_amount DECIMAL(12,2) NOT NULL,
    net_amount DECIMAL(12,2) NOT NULL,
    currency CHAR(3) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    provider_code VARCHAR(48) NOT NULL,
    provider_reference VARCHAR(191) NULL,
    scheduled_at DATETIME(3) NULL,
    paid_at DATETIME(3) NULL,
    safe_failure_code VARCHAR(80) NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
        ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    UNIQUE KEY uq_payouts_provider_reference (provider_code, provider_reference),
    KEY ix_payouts_host_status_schedule (host_user_id, status, scheduled_at),
    KEY ix_payouts_booking_status (booking_id, status),
    CONSTRAINT chk_payouts_amounts CHECK
        (gross_amount >= 0 AND fee_amount >= 0 AND net_amount >= 0 AND net_amount = gross_amount - fee_amount),
    CONSTRAINT chk_payouts_currency CHECK (currency IN ('USD', 'EUR')),
    CONSTRAINT chk_payouts_status
        CHECK (status IN ('PENDING', 'SCHEDULED', 'PROCESSING', 'PAID', 'FAILED', 'CANCELLED', 'ON_HOLD')),
    CONSTRAINT fk_payouts_booking_property FOREIGN KEY (booking_id, property_id)
        REFERENCES bookings (id, property_id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_payouts_property_owner FOREIGN KEY (property_id, host_user_id)
        REFERENCES properties (id, owner_user_id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

INSERT INTO schema_migrations (version) VALUES ('005_financial_records');
