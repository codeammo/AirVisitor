# Air Visitor Logical Database Model

**Status:** Applied schema baseline reviewed against local MySQL; the Phase 1 experience extension is confirmed and awaits migration 008 design review  
**Basis:** [Database requirements inventory](Air_Visitor_Database_Requirements.md), SRS FR-001–043, NFR-001–005, and roadmap §5  
**Scope:** MySQL-oriented logical ER model. Table/column types, indexes, exact enum values, vendor payloads, and migration SQL are not finalized by this document.

## Entity groups

| Group | Candidate entities | Main responsibility |
| --- | --- | --- |
| Accounts and access | `users`, `roles`, `user_roles`, `auth_sessions`, `account_deletion_requests`, `properties`, `role_grants`, `cohost_invitations` | Account identity, role membership, session state, deletion requests, property ownership, and scoped co-host access. |
| Verification | `verification_submissions`, `verification_evidence` | Verification state and restricted identity evidence, kept separate from ordinary account/listing data. |
| Property inventory | `properties`, `units`, `listings`, `listing_units`, `listing_photos`, `amenities`, `listing_amenities`, `house_rules`, `property_cancellation_policies` | Public listing content, physical units, and versioned property cancellation rules. |
| Availability and booking | `availability_blocks`, `calendar_connections`, `external_calendar_events`, `booking_requests`, `bookings`, `booking_units`, `booking_price_lines`, `checkout_holds`, `checkout_hold_units`, `booking_cancellations` | Internal/external blocks, request flow, confirmed stays, price breakdown snapshots, cancellation outcomes, and temporary checkout locks. |
| Traveler activity | `wishlists`, `wishlist_items`, `conversations`, `conversation_participants`, `messages`, `reviews`, `notifications` | Saved listings, authorized communication, completed-stay reviews, and event notifications. |
| Money | `transactions`, `refunds`, `payouts` | Payment outcomes, refunds linked to their original transaction, and post-stay host payouts. |
| Administration | `listing_reports`, `disputes`, `dispute_updates`, `moderation_actions`, `audit_events` | Reports, case handling, moderation decisions, and durable platform audit records. |
| Phase 1 experience extension | `experiences`, `experience_bookings`, dated experience availability/capacity, optional season/configuration records | SH-003 is included in this release. Experience listings are independent of properties. Migration 008 will add the physical experience schema; seasonal configuration remains optional. |

## Core ER diagram

The ER diagram below includes the planned experience extension. The MySQL Workbench file `airvisitor_er.mwb` currently represents the applied 001–007 baseline and matches the live database; update that target diagram together with migration 008.

```mermaid
erDiagram
    USERS ||--o{ USER_ROLES : has
    ROLES ||--o{ USER_ROLES : assigned
    USERS ||--o{ AUTH_SESSIONS : signs_in
    ROLES o|--o{ AUTH_SESSIONS : active_mode
    USERS ||--o{ PROPERTIES : owns
    USERS ||--o{ ROLE_GRANTS : receives
    PROPERTIES ||--o{ ROLE_GRANTS : scopes
    USERS ||--o{ COHOST_INVITATIONS : sends_or_receives
    PROPERTIES ||--o{ COHOST_INVITATIONS : concerns
    USERS ||--o{ VERIFICATION_SUBMISSIONS : submits
    USERS ||--o{ VERIFICATION_SUBMISSIONS : reviews
    VERIFICATION_SUBMISSIONS ||--o{ VERIFICATION_EVIDENCE : protects
    USERS ||--o{ ACCOUNT_DELETION_REQUESTS : requests
    USERS o|--o{ ACCOUNT_DELETION_REQUESTS : reviews

    PROPERTIES ||--o{ UNITS : contains
    PROPERTIES ||--o{ LISTINGS : publishes
    LISTINGS ||--o{ LISTING_UNITS : maps_to
    UNITS ||--o{ LISTING_UNITS : appears_in
    LISTINGS ||--o{ LISTING_PHOTOS : displays
    PROPERTIES ||--o{ PROPERTY_SPACE_PHOTOS : groups
    LISTINGS ||--o{ LISTING_AMENITIES : offers
    AMENITIES ||--o{ LISTING_AMENITIES : describes
    LISTINGS ||--o{ HOUSE_RULES : sets
    PROPERTIES ||--o{ PROPERTY_CANCELLATION_POLICIES : versions

    LISTINGS ||--o{ AVAILABILITY_BLOCKS : blocks
    UNITS ||--o{ AVAILABILITY_BLOCKS : blocks
    LISTINGS ||--o{ CALENDAR_CONNECTIONS : syncs
    UNITS ||--o{ CALENDAR_CONNECTIONS : syncs
    CALENDAR_CONNECTIONS ||--o{ EXTERNAL_CALENDAR_EVENTS : imports_or_exports

    USERS ||--o{ BOOKING_REQUESTS : submits
    LISTINGS ||--o{ BOOKING_REQUESTS : requested_for
    BOOKING_REQUESTS o|--o| BOOKINGS : may_become
    USERS ||--o{ BOOKINGS : books
    LISTINGS ||--o{ BOOKINGS : selected_listing
    BOOKINGS ||--|{ BOOKING_UNITS : occupies
    UNITS ||--o{ BOOKING_UNITS : reserved_unit
    BOOKINGS ||--|{ BOOKING_PRICE_LINES : snapshots
    BOOKINGS ||--o{ BOOKING_CANCELLATIONS : cancellation_history
    USERS ||--o{ BOOKING_CANCELLATIONS : requests
    PROPERTY_CANCELLATION_POLICIES ||--o{ BOOKINGS : applied_policy
    USERS ||--o{ CHECKOUT_HOLDS : creates
    LISTINGS ||--o{ CHECKOUT_HOLDS : held_listing
    CHECKOUT_HOLDS ||--|{ CHECKOUT_HOLD_UNITS : holds
    UNITS ||--o{ CHECKOUT_HOLD_UNITS : held_unit

    USERS ||--o{ WISHLISTS : owns
    WISHLISTS ||--o{ WISHLIST_ITEMS : contains
    LISTINGS ||--o{ WISHLIST_ITEMS : saved
    USERS ||--o{ CONVERSATION_PARTICIPANTS : joins
    CONVERSATIONS ||--|{ CONVERSATION_PARTICIPANTS : includes
    LISTINGS o|--o{ CONVERSATIONS : context
    BOOKING_REQUESTS o|--o{ CONVERSATIONS : context
    CONVERSATIONS ||--o{ MESSAGES : contains
    USERS ||--o{ MESSAGES : sends
    MESSAGES ||--o{ MESSAGE_READS : read_by
    USERS ||--o{ MESSAGE_READS : marks_read
    USERS ||--o{ REVIEWS : writes
    BOOKINGS ||--o| REVIEWS : eligible_stay
    LISTINGS ||--o{ REVIEWS : receives
    USERS ||--o{ NOTIFICATIONS : receives

    BOOKINGS ||--o{ TRANSACTIONS : charged_for
    TRANSACTIONS ||--o{ REFUNDS : refunded_by
    BOOKING_CANCELLATIONS ||--o{ REFUNDS : authorizes
    BOOKINGS ||--o{ PAYOUTS : earns
    USERS ||--o{ PAYOUTS : paid_to

    USERS ||--o{ LISTING_REPORTS : reports
    LISTINGS ||--o{ LISTING_REPORTS : reported
    BOOKINGS o|--o{ DISPUTES : concerns
    USERS ||--o{ DISPUTES : opens
    DISPUTES ||--o{ DISPUTE_UPDATES : tracks
    USERS ||--o{ DISPUTE_UPDATES : authors
    USERS ||--o{ MODERATION_ACTIONS : performs
    LISTINGS o|--o{ MODERATION_ACTIONS : target
    USERS ||--o{ AUDIT_EVENTS : actor

    USERS ||--o{ EXPERIENCES : hosts
    EXPERIENCES ||--o{ EXPERIENCE_BOOKINGS : receives
    USERS ||--o{ EXPERIENCE_BOOKINGS : books
    EXPERIENCE_BOOKINGS ||--o{ TRANSACTIONS : charged_for
```

## Linked-inventory relationship

`properties` owns the physical `units`. A property can publish one whole-property listing and separate room listings. `listing_units` maps each listing to the units it represents:

- Whole-property listing → every rentable unit in the property.
- Room listing → the unit or units offered by that listing.
- A booking stores the selected listing and the concrete units it occupies in `booking_units`; a temporary hold stores its units separately in `checkout_hold_units`.
- Booking and hold unit rows also reference the selected listing/property scope, so foreign keys can reject a unit that is not mapped to that listing.
- Availability checks compare requested date ranges against blocks, active checkout holds, and booking units. Confirmation must lock and recheck the affected inventory in one transaction.
- A whole-property reservation therefore conflicts with every linked room; a room reservation conflicts with the whole-property listing and that room, while unrelated rooms remain available.

This mapping is a candidate design and needs review against the SRS examples before physical schema work.

## Relationship and constraint review list

- Unique normalized email and phone rules; one-account-per-individual matching policy remains to be confirmed.
- Unique role membership per user and role; unique active co-host grant per user/property/permission combination.
- Unique property/unit/listing mappings and unique wishlist item per user/listing.
- Unique review per eligible booking, subject to the approved review policy.
- Foreign-key deletion behavior for users, KYC evidence, bookings, money records, messages, and audit history must follow approved retention rules; avoid cascading deletion of required financial/audit records.
- Prevent overlapping inventory occupancy transactionally across all units represented by whole-property or room listings.
- Use indexes for normalized identity lookup, listing location/status, booking date/status, calendar sync lookup, conversation participants/messages, notification recipient/read state, and audit/report filters.
- Keep exact monetary precision, date boundary convention, status transitions, and provider-reference uniqueness for schema review.

## Integrity and concurrency plan

The following are candidate rules for the physical MySQL design. They describe what must hold; exact DDL and index shapes will be finalized with the chosen MySQL/MariaDB version and query plans.

### Candidate uniqueness and foreign-key rules

| Data | Candidate rule | Notes |
| --- | --- | --- |
| Account email and phone | Unique normalized email and normalized phone values | Normalization rules must match the registration policy. One-account-per-person needs a stable, privacy-safe identity match; unique contact values alone do not satisfy FR-001. |
| Role membership | Unique `(user_id, role_id)` | Property-scoped co-host permissions stay in `role_grants`, not global roles. |
| Property grant | Unique active `(property_id, user_id, permission)` | Invitation acceptance/revocation and multiple grant rows need an agreed lifecycle. Enforce no duplicate active grant in the transaction. |
| Listing inventory map | Unique `(listing_id, unit_id)` | Every bookable listing must map to one or more physical units. Whole-property listings map to all units they include. |
| Booking occupancy | Unique `(booking_id, unit_id)` | A booking stores each concrete occupied unit once. Keep its booking dates on the parent booking. |
| Temporary hold occupancy | Unique `(checkout_hold_id, unit_id)` | Hold units are separate from confirmed booking units and expire by server-side time. |
| Wishlist | Unique `(wishlist_id, listing_id)` | Prevent duplicate saved listings in one user’s wishlist. |
| Review | Unique booking/stay association under the approved policy | The SRS requires a post-stay review but does not fully specify multiple travelers or multiple reviews per booking. Product confirmation needed. |
| Provider records | Unique provider event/transaction identifiers where available | Use idempotency keys for payment, refund, and calendar event processing. Provider-specific keys depend on vendor selection. |
| Historical records | Restrict destructive cascades from users/bookings to transactions, refunds, payouts, moderation and audit records | Deletion and retention policy D-06 must determine archival/anonymization behavior. |

### Candidate indexes and query shapes

- `users`: unique normalized email; unique normalized phone; verification state and account status for authorized operations.
- `properties`: owner and district; latitude/longitude or a spatial index if the selected storage/query approach supports it.
- `listings`: property, publication state, listing type; location and status for discovery and map filtering.
- `listing_units`: indexes in both directions so listing-to-unit and unit-to-listing lookups are efficient.
- `bookings`: selected listing, traveler, state, check-in and check-out dates; `booking_units` by `(unit_id, booking_id)`.
- `availability_blocks`: target listing/unit, status/source, start and end dates; use a date-overlap predicate rather than equality on dates.
- `checkout_holds`: expiry and state; `checkout_hold_units` by unit and hold.
- `calendar_connections` and `external_calendar_events`: connection, external event key, sync state and event date range.
- `conversation_participants` and `messages`: participant lookup; messages by `(conversation_id, created_at, id)` for chronological display.
- `notifications`: `(user_id, read state, created_at)` for unread counts and recent notifications.
- `transactions`, `refunds`, and `payouts`: booking/user, outcome/state, created or scheduled time, and unique provider references where provided.
- `audit_events`, `moderation_actions`, and `disputes`: subject and actor, state, and created time for admin review and reports.

Index choices should be validated using representative data and `EXPLAIN`; indexes that duplicate a unique or foreign-key index should not be added without a measured query need.

### Date overlap and linked inventory

Use one agreed date convention throughout the system. The SRS has not confirmed whether stay intervals are represented as half-open `[check_in, check_out)` ranges or another convention; D-07 must resolve this before DDL and tests. Under the proposed half-open convention, two intervals overlap when `existing_start < requested_end AND existing_end > requested_start`.

Availability for a requested listing is evaluated against the concrete units in `listing_units`, not just the listing ID. Blocks, unexpired holds, confirmed bookings, and the latest known external calendar events all participate in the check. A whole-property listing maps to all included units, which makes the full-property/room conflict rules share unit rows.

### Transaction and locking boundary

1. Resolve the selected listing to its concrete units, sorted by stable unit ID.
2. Begin an InnoDB transaction and lock those unit rows in that deterministic order with `SELECT ... FOR UPDATE`.
3. Recheck overlapping confirmed bookings, active holds, internal blocks, and synchronized external blocks for every resolved unit.
4. If available, create a checkout hold and its `checkout_hold_units` rows with a server-calculated expiry; commit. If unavailable, roll back and return an availability conflict.
5. Perform payment-provider network work outside the database transaction. Use a provider idempotency key and keep the hold until the result or expiry.
6. On successful payment, begin a new transaction, lock the same unit rows in the same order, verify the hold is still active and recheck all conflicts, then write the booking, `booking_units`, and payment outcome and consume/release the hold atomically.
7. On failure or expiry, record the failed/expired outcome and release the hold. A successful provider charge that cannot be committed because the hold expired needs a provider-supported void/refund compensation path; gateway behavior is unresolved under D-02.

The internal confirmation service in `backend/booking-inventory.ts` locks the property and its listing units, rechecks overlap, and writes the booking units and confirmation in one transaction. Local MySQL verification covers linked rooms, whole-property conflicts, adjacent dates, cancellation, and competing confirmations. All future inventory writers must take the same property lock. Frontend booking and payment integration remains pending. Active checkout holds lack stay dates and therefore block their units conservatively until expiry. External calendar feeds can change outside the transaction, and sync latency remains a D-07 risk.

## Review points before physical schema

- Confirm the entity relationships and the property → unit → listing → booking-unit representation.
- Confirm date boundaries, allowed booking/hold states, and the exact set of states that consume inventory.
- Resolve which verification identity signal enforces one account per individual without storing a reusable raw identity number for ordinary lookups.
- Resolve review cardinality, co-host grant lifecycle, KYC retention/deletion, and provider idempotency fields.
- Test the locking plan against the roadmap’s full-property, room, multi-room, external-block, and competing-checkout cases.

## Decisions and provisional boundaries

- D-01: administrator provisioning and authentication.
- D-02–03: gateway/methods, fee percentage, and payout timing.
- D-06: refund, dispute, payout eligibility, account deletion, retention, and KYC lifecycle.
- D-07: date boundary, request expiration, calendar authorization, sync schedule, and conflict policy.
- D-08: verification vendor, activation/resubmission rules, audit retention, and report formats.
- D-09: experience listing and booking scope is confirmed for Phase 1. Seasonal theme rules remain open. Migration 008 must define experience availability/capacity and booking/payment relationships without attaching experiences to properties or hardcoding provider/commercial policy.

Do not implement provider-specific schema or fixed policy values until those decisions are resolved. The applied 001–007 baseline is recorded in the migration plan. The next deliverables are the reviewed migration 008, its updated target ERD, and representative synthetic experience fixtures.
