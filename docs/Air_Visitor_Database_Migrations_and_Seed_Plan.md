# Air Visitor Database Migration and Seed Plan

**Status:** Local development in progress — migrations 001–007 applied; initial repeatable identity and linked-inventory seed is implemented and applied locally; experience migration 008 is in scope but not yet designed or applied; no production data included  
**Basis:** [Requirements inventory](Air_Visitor_Database_Requirements.md), [logical model](Air_Visitor_Database_Model.md), [data dictionary](Air_Visitor_Database_Data_Dictionary.md), SRS v1.0, and roadmap §5  
**Purpose:** Establish an ordered path from the reviewed model to a local MySQL-compatible schema and reproducible development fixtures.

## Preconditions

Before applying migrations, confirm:

1. Target engine and version. Local development uses the existing MySQL Server 8.0 on port 3306, with a separate `airvisitor` database. XAMPP's MariaDB 10.4.32 is not the selected engine. Production may use a different MySQL-compatible engine and needs a compatibility review.
2. Primary/public identifier strategy and timestamp/time-zone convention.
3. SRS decisions that affect stored fields or constraints: D-01, D-02–03, D-06–08, and D-09.
4. The candidate ER relationships and linked-inventory lock design in the logical model.

Do not point local seed scripts at production. Do not seed real personal, identity, payment, or provider credentials.

## Ordered migration plan

Migrations should be small, versioned, reviewed, repeatable in a clean database, and recorded in a `schema_migrations` table. Prefer additive expand/backfill/contract changes when data already exists. Take and verify a backup before any destructive or transforming production migration. MySQL-compatible DDL may implicitly commit, so do not assume that wrapping DDL in a transaction provides rollback.

| Proposed migration | Objects and purpose | Dependencies / exit check |
| --- | --- | --- |
| `001_identity_access` | Users, roles, user-role memberships, server-side auth sessions, account deletion requests, verification submission metadata, and protected-evidence references. | Defines secure identity/access primitives. Property-scoped grants and co-host invitations are created in `002` because they depend on properties. Confirm administrator provisioning, session policy, and KYC retention before enabling real admin/evidence workflows. |
| `002_property_inventory` | Properties, physical units, listings, listing-unit mappings, property-scoped role grants, co-host invitations, photos, amenities, listing amenities, house rules, and immutable property cancellation-policy versions. | Must represent an entire-property listing linked to all included rooms and separate room listings linked to their physical units. Enforce Phase 1 districts in application logic and database constraints where suitable. |
| `003_availability_calendar` | Availability blocks, external calendar connections, external event references, sync state, and safe sync error metadata. | Validate target XOR (listing or unit), provider-reference uniqueness, supported sync directions, and the proposed date-boundary convention. |
| `004_booking_inventory` | Booking requests, bookings, booking units, booking price lines, checkout holds, hold units, and booking cancellation records. | Implement transaction/locking logic with this migration. Confirm which booking/hold states consume inventory and test whole-property, room, multi-room, and competing-checkout cases. |
| `005_financial_records` | Transactions, refunds, and payouts, with provider/idempotency references where available. | Do not hardcode commission, payout timing, cancellation/refund policy, or provider payloads before D-02, D-03, and D-06 decisions. Add experience-transaction linkage only if SH-003 is included. |
| `006_traveler_activity` | Wishlists and items, conversations, participants, messages, reviews, and notifications. | Add participant access rules, unique wishlist/review constraints, notification indexes, and approved review eligibility behavior. |
| `007_admin_oversight` | Listing reports, disputes, dispute updates, moderation actions, and complete audit event storage/indexes. | Confirm admin provisioning, report formats, dispute transitions, event coverage, and retention. Preserve financial and audit history under deletion policies. |
| `008_experiences` | Host-managed local experiences, dated availability/capacity, traveler experience bookings, and the transaction/refund linkage needed for experience payments. Experiences have their own location and are not attached to a property. | SH-003 is confirmed for Phase 1. Finalize date/capacity locking, booking states, payment association and cancellation/refund records before writing and applying the migration. Keep provider, fee, payout and refund-policy values configurable or unresolved under D-02, D-03 and D-06. |

## Phase 1 experience scope decision

Include SRS SH-003, local experience listings and traveler bookings, in this release. This follows the established host create/edit and traveler discovery/booking flows. Experience listings remain independent of properties, consistent with the product direction. D-09's seasonal theme rules remain open and do not block experience scope. The operational schema decisions for dated capacity, booking transitions and cancellation/refunds are migration 008 design work; this decision does not approve a payment provider or fixed commercial policy.

## Local migration progress

- `001_identity_access` through `007_admin_oversight` — applied locally to `airvisitor`. The live `schema_migrations` ledger contains all seven versions.
- Baseline ERD verification — `docs/airvisitor_er.mwb` matches the live schema: 46 tables, 388 columns and 106 foreign-key relationships. It represents the applied 001–007 baseline and does not yet include the planned experience extension.
- Initial development seed — `npm run seed:dev` creates two synthetic accounts, a synthetic verified host record, Dalawella Coast House, one entire-property listing linked to three rooms, and three separately listed rooms. It uses the same `scrypt` helper as registration, is restricted to loopback MySQL and the `airvisitor` database, and was run twice without inserting duplicate fixture rows. The broader booking, calendar, communication, financial, moderation, and experience scenarios below remain pending.
- `008_experiences` — confirmed in Phase 1 scope; not yet drafted or applied. Design its experience-specific availability/capacity and booking/payment relationships, then update the target ERD before applying it.
- `009` onward — not proposed.

For each migration: review SQL; apply to a disposable empty database; check foreign keys and unique constraints; exercise rollback/recovery or the documented forward-fix procedure; then apply to a staging copy before production.

## Local development seed set

Seed records are synthetic and environment-scoped. Use reserved `.test` email addresses, fake phone numbers, no real NIC/passport/selfie content, and no live provider references. Passwords must be hashed using the application’s production password-hashing function; never place plaintext passwords in a committed SQL seed file. Sensitive evidence fixtures should be absent or use inert fake storage references.

| Fixture group | Seed contents | What it verifies |
| --- | --- | --- |
| Roles and accounts | Traveler, host, and co-host test accounts; administrator fixture only after a local-only admin bootstrap method is approved; verified, pending-review, and suspended examples. | Role switching, account status screens, verification gates, and permission checks. |
| Dalawella linked inventory | One Galle property, three physical room units, one entire-property listing mapped to all three units, and three room listings each mapped to its own unit. Add photos and amenities by safe local fixture references. | Entire property blocks every room; a booked room blocks the whole-property listing and that room; unrelated rooms remain available. |
| Other district coverage | One Matara listing and one Hambantota listing with synthetic content, plus one out-of-scope fixture used only for a rejected-validation test. | Southern Province search scope, allowed district publication, and server rejection of out-of-scope locations. The rejected fixture must not appear as a published listing. |
| Request and instant-book cases | One available request-to-book flow; one available instant-book flow; one failed payment case with no confirmed booking; one expired hold; one non-overlapping completed stay. | Both booking journeys, failed-payment behavior, expiry handling, and completed-stay review eligibility. |
| Calendar and contention cases | A unit-level external busy block, a whole-property block, and coordinated competing checkout fixture inputs. | Internal/external block propagation and deterministic concurrent-lock testing. External sync delay should be measured separately. |
| Communication and traveler activity | A conversation with traveler/host participants, a permitted co-host participant, a few timestamped messages, one saved listing, and event notifications. | Participant access, co-host permission scope, ordering, wishlist uniqueness, unread counts, and routing. |
| Financial and admin cases | Synthetic successful and failed transactions; a refund linked to an original transaction and cancellation; a payout with explicitly supplied test amounts; one listing report, one dispute, moderation decision, and audit events. | Transaction history, referential integrity, admin review, audit retrieval, and preservation of financial history. Do not derive test fee values from an unapproved production policy. |
| Verification cases | Submission metadata for not-started, pending, approved, and rejected states; evidence metadata only if local encrypted-storage behavior is implemented. | Status flow and reviewer authorization without exposing or storing real identity records. |

## Seed lifecycle and safeguards

- Keep reusable fixture definitions under a development-only seed command, separate from schema migrations.
- Make seed execution repeatable by using stable fixture keys or upserts; never reset or overwrite user-entered records in a shared environment.
- Mark fixtures clearly as synthetic and omit them from production deployments.
- Use explicit, non-overlapping date windows for ordinary booking fixtures. Create conflicting dates only in isolated concurrency-test setup.
- Keep rates and amounts synthetic. Use explicit currency codes and exact decimal amounts; do not rely on live exchange rates or unapproved service-fee/refund policies.
- Do not include raw KYC, personal messages, actual host details, or secrets in source control.
- Keep experience fixtures in a separate development seed module; include them in the Phase 1 seed command after migration 008 is finalized.

## Completion checks for this deliverable

- Migration order respects foreign-key dependencies and keeps KYC/storage permissions separate from public listing data.
- Seed fixtures cover both booking flows and all linked-inventory cases in SRS §5.3/Table 2.
- Failed payment never creates a confirmed unpaid Instant Book booking.
- Re-running a development seed does not create duplicate users, listings, or associations.
- No open Product decision is silently converted into a fixed production rule.

Migrations 001–007 are applied locally. The next database-design step is to define and review `008_experiences`, update the target ERD and dictionary to match it, then apply the migration locally. This plan itself does not create tables or insert data.
