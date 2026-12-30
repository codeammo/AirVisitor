# Air Visitor Candidate Data Dictionary

**Status:** Draft — logical field definitions for review  
**Related:** [Requirements inventory](Air_Visitor_Database_Requirements.md), [Logical database model and ER diagram](Air_Visitor_Database_Model.md)  
**Scope:** This defines candidate data responsibilities and key relationships. It is not executable MySQL DDL; precise SQL types, nullability, status values, and indexes are deferred to the reviewed physical schema.

## Conventions

- `id` means a generated primary key. Whether to use numeric IDs, UUIDs, or separate public identifiers is an engineering decision.
- Names ending in `_id` are foreign-key candidates. All foreign-key deletion behavior must respect retention and audit requirements.
- Money is stored as exact decimal values with an explicit ISO currency code; never use floating point for amounts.
- Timestamps use UTC consistently. Stay date boundaries and timezone policy require confirmation under SRS D-07.
- Status names below are descriptive examples, not approved enums.
- Sensitive verification evidence is stored separately from general account data. Store protected references and review metadata in the database, not unencrypted identity images or biometric templates.

## Accounts, roles and verification

| Entity | Candidate fields and meaning | Key relationships / rules | SRS |
| --- | --- | --- | --- |
| `users` | `id`; `name`; `email_normalized`; `phone_normalized`; `password_hash`; `account_status`; `created_at`; `updated_at`; optional `deactivated_at` | Unique normalized contact fields. Account-per-individual matching requires a privacy-safe verified identity signal, not just unique email/phone. No plaintext password. | FR-001–004, FR-025–026, FR-037 |
| `roles` | `id`; `code`; `display_name`; `description` | Candidate codes: traveler, host, co-host, administrator. Admin provisioning/authentication is D-01. | FR-002, FR-026, D-01 |
| `user_roles` | `user_id`; `role_id`; `granted_at`; `granted_by_user_id`; optional `revoked_at` | Unique `(user_id, role_id)` while active; preserve who granted/revoked an administrative role if applicable. | FR-002, FR-026 |
| `auth_sessions` | `id`; `user_id`; hash of a cryptographically random session token; optional `active_role_id`; `issued_at`; `last_seen_at`; `expires_at`; optional `revoked_at` | Store only a token hash; switching active mode must still verify current role membership and property-scoped grants. Session lifetime and idle timeout need a security policy. | FR-002, FR-026, FR-025 |
| `account_deletion_requests` | `id`; `user_id`; `requested_at`; `status`; optional `reviewed_at`; optional `reviewed_by_user_id`; optional `resolution_note` | Request history belongs to an account. Processing, cancellation, and retention policy are D-06. | FR-006, D-06 |
| `verification_submissions` | `id`; `user_id`; `document_kind`; protected document identifier or provider reference; `mobile_number`; `status`; `automated_check_result`; `submitted_at`; optional `decided_at`; optional `reviewer_user_id`; optional `decision_reason` | One user can have submission history. Pending/approved/rejected transition policy and resubmission rules are D-08. Restrict reviewer access. | FR-021–024, D-08 |
| `verification_evidence` | `id`; `submission_id`; `evidence_kind`; encrypted object/storage reference; `content_type`; `size_bytes`; `created_at`; optional `retention_until` | Evidence is kept in an access-restricted store; encryption keys and access logs are managed outside ordinary listing access. Retention is D-06/D-08. | FR-021–024, §6 |

## Property, listing and inventory

| Entity | Candidate fields and meaning | Key relationships / rules | SRS |
| --- | --- | --- | --- |
| `properties` | `id`; `owner_user_id`; `name`; address/location components; `district_code`; `latitude`; `longitude`; `created_at`; `updated_at` | Owned by a host account. Phase 1 district validation is server-enforced. Authoritative boundary source remains an engineering/product input. | FR-007, FR-010, NFR-004 |
| `units` | `id`; `property_id`; `name`; `unit_kind`; `guest_capacity`; `active` | Physical rentable rooms/spaces within a property. The whole-property option maps to the included units; room options map to their room units. | FR-010, FR-012 |
| `listings` | `id`; `property_id`; `listing_kind`; `title`; `description`; `guest_capacity`; `base_rate`; `currency`; `publication_status`; `published_at`; `created_at`; `updated_at` | Listing kind supports entire property, private room, and shared room. Valid geographic listings can publish without prior admin approval. Price structure may need separate rate records if variable rates are confirmed. | FR-007, FR-009–012 |
| `listing_units` | `listing_id`; `unit_id`; optional `included_capacity` | Unique pair. A whole-property listing maps to all included units; each room listing maps to its offered unit(s). Update mapping and booking locks consistently. | FR-012, FR-016–018 |
| `listing_photos` | `id`; `listing_id`; storage reference; `caption`; `display_order`; `is_cover`; `created_at` | Photo bytes live in object/file storage; database stores metadata and a protected/stable reference. | FR-011 |
| `property_space_photos` | `id`; `property_id`; `space_category`; storage reference; `alt_text`; `display_order`; `created_at` | Optional property-level gallery grouped by bedroom, kitchen, bathroom, living room, garden, pool, balcony, or other. Stored separately from the listing cover/gallery and from rentable `units`. | FR-011; host rooms-and-spaces UI |
| `amenities` | `id`; `code`; `name`; optional `description` | Shared amenity catalogue. | FR-011 |
| `listing_amenities` | `listing_id`; `amenity_id` | Unique pair; associates amenities with a listing. | FR-011 |
| `house_rules` | `id`; `listing_id`; `rule_code`; `label`; `details`; `display_order` | Listing-specific displayable rules. | FR-011 |
| `property_cancellation_policies` | `id`; `property_id`; `version`; rule definition; `effective_from`; optional `effective_until`; `created_at` | Treat versions as immutable so existing bookings retain the rule applicable when booked. Exact refund windows and outcomes are D-06. | FR-034, D-06 |

## Availability, calendars and bookings

| Entity | Candidate fields and meaning | Key relationships / rules | SRS |
| --- | --- | --- | --- |
| `availability_blocks` | `id`; exactly one target (`listing_id` or `unit_id`); `start_date`; `end_date`; `source_kind`; `status`; optional `source_reference`; optional creator; timestamps | Target must be a listing or a physical unit, never both. Check overlap against the concrete units represented by a listing. Requires `end_date > start_date`; application date-boundary behavior remains D-07. | FR-016–020 |
| `calendar_connections` | `id`; exactly one target (`listing_id` or `unit_id`); `provider_code`; `sync_direction`; optional label/calendar reference; protected credential reference; `sync_status`; sync/error timestamps and safe error summary | Provider is iCal or Google Calendar. Do not store provider secrets or raw feed URLs in ordinary database fields. Auth method, directions, schedule and conflict policy are D-07. | FR-019–020, D-07 |
| `external_calendar_events` | `id`; `calendar_connection_id`; unique provider event key; `start_date`; `end_date`; `external_state`; `blocks_availability`; `last_seen_at`; optional `last_synced_at` | Imported busy periods feed availability. Store only necessary event metadata; do not copy personal event titles/descriptions. | FR-019–020 |
| `booking_requests` | `id`; `traveler_user_id`; `listing_id`; `start_date`; `end_date`; `guest_count`; `status`; `requested_at`; optional `expires_at`; optional `decided_at`; optional `decided_by_user_id`; optional `booking_id` | Request may proceed to at most one booking. Approval must recheck availability. Expiry/rejection/payment timing are D-07. Request messages live in conversations/messages. | FR-014, FR-016, §5.2, D-07 |
| `bookings` | `id`; `traveler_user_id`; `listing_id`; `status`; `start_date`; `end_date`; `guest_count`; `currency`; `subtotal`; `total`; `cancellation_policy_id`; `created_at`; optional `confirmed_at`; optional `cancelled_at` | A booking references its selected listing and the immutable policy version used at booking time. State values and exact price components require review. | FR-014–018, FR-031–034 |
| `booking_units` | `booking_id`; `property_id`; selected `listing_id`; `unit_id` | Unique booking/unit pair. Composite foreign keys ensure the occupied unit belongs to the selected listing and same property. Contains every physical unit occupied by the stay; this is the canonical cross-listing conflict set. | FR-012, FR-016–018 |
| `booking_price_lines` | `id`; `booking_id`; `line_kind`; `label_snapshot`; `amount`; `currency`; `display_order` | Immutable price breakdown snapshot so later rate changes do not rewrite the traveler’s booking history. Exact line kinds are not specified by the SRS. | FR-015, FR-031, FR-036 |
| `checkout_holds` | `id`; `traveler_user_id`; `listing_id`; `status`; `expires_at`; `created_at`; optional provider idempotency reference | Temporary server-side checkout claim; must expire and must not itself count as a confirmed booking/payment. | FR-016, §5.1 |
| `checkout_hold_units` | `checkout_hold_id`; `property_id`; selected `listing_id`; `unit_id` | Unique hold/unit pair. Composite foreign keys ensure held units belong to the selected listing and same property. Hold all concrete units represented by the listing, sorted/locked consistently. | FR-016–018 |
| `booking_cancellations` | `id`; `booking_id`; `requested_by_user_id`; `requested_at`; `policy_version_id`; `decision`; `refund_amount`; `currency`; optional `resolved_at`; optional `reason` | Records cancellation evaluation against the booking’s policy version and links to refund records. Policy outcomes remain D-06. | FR-034, D-06 |

## Traveler activity and communication

| Entity | Candidate fields and meaning | Key relationships / rules | SRS |
| --- | --- | --- | --- |
| `wishlists` | `id`; `user_id`; `name`; `created_at` | Owned by a traveler. A single default wishlist can be enforced if that is the intended UI behavior. | FR-003 |
| `wishlist_items` | `wishlist_id`; `listing_id`; `saved_at` | Unique `(wishlist_id, listing_id)`. | FR-003 |
| `conversations` | `id`; optional `listing_id`; optional `booking_request_id`; optional `booking_id`; `created_at`; `updated_at` | Context identifies the relevant stay/request. At least two authorized participants are expected; exact thread lifecycle is not specified. | FR-014, FR-028 |
| `conversation_participants` | `conversation_id`; `user_id`; `participant_kind`; optional `joined_at`; optional `left_at` | Unique active participant per conversation. Co-host access is checked against property messaging permission. | FR-005, FR-028 |
| `messages` | `id`; `conversation_id`; `sender_user_id`; `body`; `created_at` | Timestamped text; access is limited to active authorized participants. SRS does not set a maximum message length. | FR-028 |
| `message_reads` | `message_id`; `user_id`; `read_at` | Per-recipient read state, including co-host participants. The service must ensure the reader belongs to the conversation. | FR-028 |
| `reviews` | `id`; `booking_id`; `listing_id`; `traveler_user_id`; `rating`; `body`; `submitted_at`; optional `visibility_status` | Must correspond to an eligible completed stay and associated listing. Final review cardinality/moderation policy needs confirmation. | FR-029 |
| `notifications` | `id`; `user_id`; `event_kind`; `title`; `body`; optional `target_path`/resource reference; `created_at`; optional `read_at` | Recipient and event are queryable for unread counts/history. Generate from booking, payment, cancellation, message, reminder, and update events. | FR-030 |

## Payments, refunds and payouts

| Entity | Candidate fields and meaning | Key relationships / rules | SRS |
| --- | --- | --- | --- |
| `transactions` | `id`; `booking_id`; optional `experience_booking_id`; `payer_user_id`; `amount`; `currency`; `status`; `provider`; optional `provider_reference`; optional `idempotency_key`; `created_at`; optional `settled_at` | An unpaid/failed Instant Book transaction cannot confirm a booking. USD/EUR supported; gateway and payment methods are D-02. | FR-031–033, FR-036 |
| `refunds` | `id`; `transaction_id`; `booking_cancellation_id`; `amount`; `currency`; `status`; optional `provider_reference`; `created_at`; optional `completed_at` | Refund belongs to its original transaction and cancellation outcome. Provider compensation behavior is D-02/D-06. | FR-034 |
| `payouts` | `id`; `booking_id`; `host_user_id`; `gross_amount`; `fee_amount`; `net_amount`; `currency`; `status`; optional `scheduled_at`; optional `paid_at`; optional `provider_reference` | Post-stay host payout; amounts reconcile (`net = gross - fee`). Fee and timing are D-03. | FR-033, FR-035 |

## Administration and audit

| Entity | Candidate fields and meaning | Key relationships / rules | SRS |
| --- | --- | --- | --- |
| `listing_reports` | `id`; `listing_id`; `reporter_user_id`; `reason_code`; optional `details`; `status`; `created_at`; optional `resolved_at` | Reports published listings for admin review. | FR-038 |
| `disputes` | `id`; optional `booking_id`; `opened_by_user_id`; `category`; `description`; `status`; `created_at`; optional `assigned_admin_user_id`; optional `resolved_at` | Supports complaints with or without a booking unless Product narrows scope. Resolution policy and state transitions are D-06. | FR-039–040, D-06 |
| `dispute_updates` | `id`; `dispute_id`; `author_user_id`; `body`; `created_at`; `visibility` | History of case notes/updates, with participant/admin visibility defined by policy. | FR-039–040 |
| `moderation_actions` | `id`; `admin_user_id`; `target_kind`; `target_id`; `action_kind`; `reason`; `created_at`; optional `reversed_at` | Durable record of post-publication removal or other moderation. Polymorphic target requires application-level target validation unless modeled as typed target tables. | FR-023, FR-038, FR-040 |
| `audit_events` | `id`; `actor_user_id`; `action_kind`; `target_kind`; `target_id`; safe structured change summary; `created_at`; optional request/correlation reference | Append-only or otherwise tamper-protected records for configured platform activity. Event list and retention are D-08. Avoid copying sensitive KYC payloads into audit text. | FR-027, FR-037–041 |

## Phase 1 experience extension

| Entity | Candidate fields and meaning | Key relationships / rules | SRS |
| --- | --- | --- | --- |
| `experiences` | `id`; `host_user_id`; title/description; independent meeting location; duration; per-person price/currency; maximum participants; publication state; timestamps | Included in Phase 1. An experience has its own location and must not reference a property. Date-level availability and capacity are modeled by migration 008. | SH-003, D-09 |
| `experience_bookings` | `id`; `experience_id`; `traveler_user_id`; experience date; participant count; status; price/currency snapshot | Included in Phase 1. Capacity must be rechecked and reserved transactionally for the selected date. Migration 008 must define the transaction/refund association without assuming a payment provider or fixed refund policy. | SH-003, D-09 |
| Seasonal configuration | Candidate season key, date range, and theme key | May remain application configuration rather than relational data. Do not model as a required table until theme rules are decided. | SH-001, D-09 |

## Review questions for this dictionary

1. Confirm internal ID/public ID strategy and the chosen MySQL/MariaDB engine/version before assigning concrete types.
2. Confirm the privacy-safe identity matching mechanism for FR-001 and which KYC attributes must be retained.
3. Confirm listing pricing/rate variation, cancellation policy versioning, date boundaries, booking state transitions, and review cardinality.
4. Design experience date availability, capacity locking, booking transitions, and their transaction/refund linkage for migration 008.
5. Confirm user deletion and retention behavior before specifying nullable foreign keys or cascade rules.

After these review points, this candidate dictionary can be converted into ordered migrations and seed data without inventing unresolved business policy.
