-- Air Visitor migration 006: wishlists, communication, reviews, notifications.
-- Target: MySQL 8.0; local database: airvisitor.
-- Apply after 005_financial_records.sql has completed successfully.
-- Participant authorization and review eligibility must be checked by the service.

USE airvisitor;

CREATE TABLE wishlists (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id BIGINT UNSIGNED NOT NULL,
    name VARCHAR(100) NOT NULL,
    is_default TINYINT(1) NOT NULL DEFAULT 0,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    default_slot TINYINT GENERATED ALWAYS AS (CASE WHEN is_default = 1 THEN 1 ELSE NULL END) STORED,
    PRIMARY KEY (id),
    UNIQUE KEY uq_wishlists_one_default (user_id, default_slot),
    KEY ix_wishlists_user_created (user_id, created_at),
    CONSTRAINT chk_wishlists_default CHECK (is_default IN (0, 1)),
    CONSTRAINT fk_wishlists_user FOREIGN KEY (user_id)
        REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE wishlist_items (
    wishlist_id BIGINT UNSIGNED NOT NULL,
    listing_id BIGINT UNSIGNED NOT NULL,
    saved_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (wishlist_id, listing_id),
    KEY ix_wishlist_items_listing (listing_id, wishlist_id),
    CONSTRAINT fk_wishlist_items_wishlist FOREIGN KEY (wishlist_id)
        REFERENCES wishlists (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_wishlist_items_listing FOREIGN KEY (listing_id)
        REFERENCES listings (id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE conversations (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    listing_id BIGINT UNSIGNED NULL,
    booking_request_id BIGINT UNSIGNED NULL,
    booking_id BIGINT UNSIGNED NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
        ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    KEY ix_conversations_listing_updated (listing_id, updated_at),
    KEY ix_conversations_request_updated (booking_request_id, updated_at),
    KEY ix_conversations_booking_updated (booking_id, updated_at),
    CONSTRAINT chk_conversation_single_context CHECK
        ((listing_id IS NOT NULL) + (booking_request_id IS NOT NULL) + (booking_id IS NOT NULL) <= 1),
    CONSTRAINT fk_conversations_listing FOREIGN KEY (listing_id)
        REFERENCES listings (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_conversations_booking_request FOREIGN KEY (booking_request_id)
        REFERENCES booking_requests (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_conversations_booking FOREIGN KEY (booking_id)
        REFERENCES bookings (id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE conversation_participants (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    conversation_id BIGINT UNSIGNED NOT NULL,
    user_id BIGINT UNSIGNED NOT NULL,
    participant_kind VARCHAR(16) NOT NULL,
    joined_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    left_at DATETIME(3) NULL,
    active_slot TINYINT GENERATED ALWAYS AS (CASE WHEN left_at IS NULL THEN 1 ELSE NULL END) STORED,
    PRIMARY KEY (id),
    UNIQUE KEY uq_conversation_participants_active (conversation_id, user_id, active_slot),
    KEY ix_conversation_participants_user (user_id, left_at, conversation_id),
    CONSTRAINT chk_conversation_participant_kind
        CHECK (participant_kind IN ('TRAVELER', 'HOST', 'CO_HOST', 'ADMIN')),
    CONSTRAINT fk_conversation_participants_conversation FOREIGN KEY (conversation_id)
        REFERENCES conversations (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_conversation_participants_user FOREIGN KEY (user_id)
        REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE messages (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    conversation_id BIGINT UNSIGNED NOT NULL,
    sender_user_id BIGINT UNSIGNED NOT NULL,
    body TEXT NOT NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    KEY ix_messages_conversation_order (conversation_id, created_at, id),
    KEY ix_messages_sender_time (sender_user_id, created_at),
    CONSTRAINT chk_messages_body CHECK (CHAR_LENGTH(TRIM(body)) > 0),
    CONSTRAINT fk_messages_conversation FOREIGN KEY (conversation_id)
        REFERENCES conversations (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_messages_sender FOREIGN KEY (sender_user_id)
        REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

ALTER TABLE bookings
    ADD UNIQUE KEY uq_bookings_review_context (id, listing_id, traveler_user_id);

-- Read state is per recipient, which supports conversations with co-host participants.
CREATE TABLE message_reads (
    message_id BIGINT UNSIGNED NOT NULL,
    user_id BIGINT UNSIGNED NOT NULL,
    read_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (message_id, user_id),
    KEY ix_message_reads_user_time (user_id, read_at),
    CONSTRAINT fk_message_reads_message FOREIGN KEY (message_id)
        REFERENCES messages (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_message_reads_user FOREIGN KEY (user_id)
        REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Review cardinality/eligibility is enforced in the service until Product confirms policy.
CREATE TABLE reviews (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    booking_id BIGINT UNSIGNED NOT NULL,
    listing_id BIGINT UNSIGNED NOT NULL,
    traveler_user_id BIGINT UNSIGNED NOT NULL,
    rating TINYINT UNSIGNED NOT NULL,
    body TEXT NOT NULL,
    visibility_status VARCHAR(16) NOT NULL DEFAULT 'PUBLISHED',
    submitted_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    KEY ix_reviews_listing_visibility_time (listing_id, visibility_status, submitted_at),
    KEY ix_reviews_traveler_time (traveler_user_id, submitted_at),
    CONSTRAINT chk_reviews_rating CHECK (rating BETWEEN 1 AND 5),
    CONSTRAINT chk_reviews_visibility
        CHECK (visibility_status IN ('PUBLISHED', 'HIDDEN', 'REMOVED')),
    CONSTRAINT fk_reviews_booking_listing_traveler FOREIGN KEY (booking_id, listing_id, traveler_user_id)
        REFERENCES bookings (id, listing_id, traveler_user_id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE notifications (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id BIGINT UNSIGNED NOT NULL,
    event_kind VARCHAR(48) NOT NULL,
    title VARCHAR(160) NOT NULL,
    body VARCHAR(500) NOT NULL,
    target_path VARCHAR(512) NULL,
    event_reference VARCHAR(191) NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    read_at DATETIME(3) NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_notifications_idempotent_event (user_id, event_kind, event_reference),
    KEY ix_notifications_user_unread_time (user_id, read_at, created_at),
    CONSTRAINT fk_notifications_user FOREIGN KEY (user_id)
        REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

INSERT INTO schema_migrations (version) VALUES ('006_traveler_activity');
