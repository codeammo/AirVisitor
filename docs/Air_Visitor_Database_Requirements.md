# Air Visitor Database Requirements Inventory

**Status:** Step 1 draft — requirements mapped, schema not yet designed  
**Source:** [Air Visitor SRS v1.0](Air_Visitor_SRS_v1.0.docx), [Project Roadmap](Air_Visitor_Project_Roadmap.docx)  
**Purpose:** Trace the SRS requirements to the information the database must retain or make queryable. This inventory is an input to the ER diagram and does not prescribe final table names, columns, or vendor payloads.

## Scope and modelling notes

- Phase 1 is limited to Galle, Matara, and Hambantota. English, USD, and EUR are in launch scope.
- Accommodation, linked rooms, booking, availability, identity verification, messaging, reviews, notifications, payments, payouts, and administration are Must Have requirements.
- Seasonal themes and local experiences are Should Have requirements. They are listed separately so their schema scope can be confirmed before they are mixed into the core model.
- Data fields and state values not specified by the SRS remain design or Product decisions. The inventory does not settle open business policies.
- A separate BRD file was not available in the project folder. The SRS identifies the baseline BRD and maps its topics in the coverage register.

## Requirements-to-data map

| Domain | SRS trace | Information the system must retain or query | Data and integrity implications |
| --- | --- | --- | --- |
| Accounts and identity | FR-001, FR-002, FR-021–026; D-01, D-08 | Account identity and contact details; account status; verification state and submission history; role membership; signed-in session; authorized actions | Prevent duplicate accounts per individual; hash passwords; distinguish account, verification and role state; enforce role and resource permissions server-side. Administrator provisioning is unresolved. |
| Co-host access | FR-005, FR-026 | Invitations, sender and recipient, property scope, granted permissions, invitation status and relevant timestamps | A grant is scoped to one property and one or more explicit permissions; access checks must use the active grant. |
| Properties, listings and geography | FR-007–013; NFR-004–005; D-11 | Property ownership and location; district and coordinates; listing type, content, amenities, rules, photos, prices and publication state; map/search location | A property can have a whole-property listing and room listings. Reject out-of-scope locations on the server. Hosts publish valid listings directly; admin moderation is post-publication. Authoritative boundary source is still needed. |
| Availability and calendar links | FR-016–020; NFR-001–003; D-07 | Internal date blocks; source and state of each block; external calendar connection and sync state; imported and exported events; timestamps and errors needed to operate sync | Date-range queries must account for internal and external blocks and linked inventory. Polling or webhook timing, calendar authorization, date boundary semantics, and conflict policy are unresolved. |
| Requests, bookings and inventory | FR-014–018, FR-031–032; NFR-001–002; §5.1–5.3; D-07 | Booking requests and replies; selected listing and booking units; guest count and dates; booking state; checkout hold and expiry; confirmation outcome; links between a booking and all units it occupies | Lock and recheck inventory transactionally at checkout. A whole-property booking blocks every linked room; a room booking blocks the whole-property listing and the selected room(s), but not unrelated free rooms. Request expiry and rejection behavior are unresolved. |
| Messaging and notifications | FR-028, FR-030 | Conversation participants and property/request/booking context where applicable; timestamped messages; notification recipient, event, destination, read state and creation time | Only authorized participants and permitted co-hosts may access or send. Notifications must represent booking, payment, cancellation, message, reminder, and update events. |
| Reviews | FR-003, FR-011, FR-029 | Review author, completed stay/listing association, rating, text and submission time | Reviews are submitted after a stay and displayed against the associated listing. Eligibility and duplicate prevention should be enforceable against the stay relationship. |
| Payments and refunds | FR-015, FR-031–036; D-02, D-03, D-06 | Payment transaction, booking reference, amount, currency, outcome, provider reference; cancellation decision and refund record linked to its original payment | Failed payment must not confirm an Instant Book reservation. Support USD and EUR. Gateway, payment methods, cancellation/refund policies, and provider-specific records remain open. |
| Payouts | FR-004, FR-033, FR-035; D-03, D-06 | Host payee, eligible booking/payment, gross amount, fee, net amount, payout state and provider reference | Payout is post-stay and net of the platform service fee. Fee percentage and timing are unconfirmed; do not encode them as fixed policy. |
| Account deletion and privacy | FR-006, FR-024–027; §6; D-06, D-08 | Deletion request and status; consent or policy evidence if required; restricted verification evidence and access history | Separate sensitive KYC/face data from ordinary marketplace records, encrypt it, and restrict access. Retention, deletion processing, consent and access-review rules need approval. |
| Moderation, disputes and audit | FR-023, FR-027, FR-037–041; D-01, D-06, D-08 | Admin account actions; listing reports and moderation decisions/reasons; dispute or complaint and its handling; auditable actor/action/subject/time; reportable activity | Administrative actions need authorization and durable audit records. Exact audit events, retention, dispute policy, and report definitions/formats remain open. |
| Preferences and launch configuration | FR-042–043; SH-001–002; D-04, D-05, D-09 | User currency preference; supported currencies and launch districts; optional season/theme configuration; extensible region, language and currency configuration | Keep Phase 1 restrictions active while allowing later expansion. Seasonal rules and regional rollout sequence need confirmation; not every setting necessarily requires a database table. |
| Local experiences (Should Have) | SH-003; D-09 | If in scope: experience host, content, location, schedule/availability, capacity, price, booking, payment/confirmation and associated notifications | Include in the core ER model only after experience booking and payment policies are confirmed. The current SRS marks this capability Should Have. |

## Scenarios the model must support

1. A property with three room listings and one whole-property listing.
2. One room booked: block that room and the whole-property listing for overlapping dates; keep other free rooms available.
3. Multiple rooms booked: block those rooms and the whole-property listing; leave unbooked rooms available.
4. Whole property booked: block the whole-property listing and all linked rooms.
5. Apply the same linked blocking whether the source is an internal booking or an external calendar event.
6. Two travelers attempt conflicting checkout for the same inventory and dates: at most one can confirm.
7. A failed Instant Book payment leaves the booking unconfirmed; a successful full payment confirms it and creates the corresponding history and notification records.
8. An authorized co-host can perform only the granted actions for the invited property; another property remains inaccessible.
9. An escalated identity submission is available to authorized reviewers while remaining inaccessible to ordinary roles.

## SRS decisions that affect the model

- **D-01:** administrator provisioning, authentication, and access control.
- **D-02–03:** payment provider/methods, commission, and payout timing.
- **D-06:** cancellation/refund, dispute, payout eligibility, account deletion, and sensitive-data retention policies.
- **D-07:** request expiry/rejection, date boundaries, sync intervals, calendar conflicts, and calendar authorization.
- **D-08:** verification provider, activation and resubmission behavior, audit retention, and report definitions.
- **D-09:** seasonal theme rules and experience listing/booking policies.
- **D-11:** listing-view reference acceptance details.

These decisions should be recorded alongside the design rather than guessed in the schema.

## Step 1 completion and next input

This inventory maps the SRS requirements to data responsibilities and identifies the constraints and unresolved policies that affect the model. The next database-design step is to turn these responsibilities into candidate entities and relationships, then draw and review the MySQL ER diagram against the linked-inventory scenarios.
