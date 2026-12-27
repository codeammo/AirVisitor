# Air Visitor requirements gap analysis

## Scope

Reviewed the Air Visitor BRD v1.0 (`DOC-01-BRD_Air_Visitor_v1.0.pdf`), SRS v1.0 (`Air_Visitor_SRS_v1.0.docx`) and the React application source. The SRS is a draft baseline. This is a source-level comparison of the frontend, not a production acceptance test. No external service credentials or live integration environments were supplied.

The main traveler, host, experience and admin screens already exist. Most launch-critical gaps are in the services behind them. The current application stores working data in browser state and uses simulated operations. A screen being present does not establish that its requirement is met across users or sessions.

## Requirement coverage

| Requirements | Current coverage | Remaining work |
| --- | --- | --- |
| FR-001–005, FR-026 | Sign-in, sign-up, mode switching, host and co-host workspace and invitation controls exist. Permissions are checked in the UI. | Persist one account per person, invitations and property-scoped permissions. Enforce authorization on every server operation, including administrator access. |
| FR-006, FR-025 | Profile includes account deletion request and password management UI. Passwords are handled in client state. | Store deletion requests securely with a review and retention process. Hash passwords server-side and implement secure sessions and genuine password-reset delivery. |
| FR-007–009, NFR-004 | District selection, map controls and direct publishing are available. Search is oriented to Southern Province. Listing validation was intentionally relaxed for the earlier walkthrough. | Validate coordinates against the allowed boundary on the server for create and publish. Reject invalid listings and ensure map/search bounds are enforced. Keep post-publication moderation available. |
| FR-010–013 | Listing types, property details, linked rooms and a pan/zoom map have UI and local logic. Detail views include photos, amenities, rules, pricing, availability and reviews. | Persist inventory relationships and query available listings within the actual map viewport. Verify multi-room booking, price breakdown and both directions of linked blocking with real data. The current map is a local illustration. |
| FR-014–018 | Request, host response, checkout and linked inventory checks are represented in the interface. | Implement shared inventory, transactional checkout holds, expiration and atomic confirmation. Test simultaneous attempts and overlapping full-property and room reservations. |
| FR-019–020, NFR-002 | Calendar and sync controls exist. The current sync adds an example block and export creates a browser-local file. | Implement persistent iCal and Google connections, inbound and outbound updates, polling or webhooks, retries and linked blocking. Show sync status and conflicts. Verify the double-booking target under concurrent and external updates. |
| FR-021–024 | Identity screens collect document, mobile and selfie inputs. Admin review controls exist. | Integrate real OTP, identity and face matching. Route flagged submissions to authorized reviewers with actual evidence. Encrypt sensitive records, restrict access and establish retention and deletion rules. Current checks do not verify identity. |
| FR-027–030 | Messaging, reviews, notifications and an admin audit view are visible. Messages have timestamps. | Persist and authorize messages, reviews, notifications and audit events centrally. Deliver payment, cancellation, reminder and message notifications from real events. Define audit event coverage and retention. |
| FR-031–036, FR-043 | Checkout, cancellation, transaction and payout displays exist. Payment success is simulated. Currency selection is available. | Integrate the approved gateway for USD/EUR, secure payment confirmation and failure recovery. Record transactions, apply property cancellation/refund rules and schedule net post-stay payouts with configurable fees. Ensure unpaid bookings cannot confirm. |
| FR-037–041 | Admin dashboard, account controls, listing moderation, verification, disputes, reporting and audit screens exist. | Persist and authorize actions, support evidence and dispute history, and produce reports from real platform activity. Confirm reporting definitions and administrator provisioning. |
| FR-042, SH-001–003 | English, seasonal styling and experience creation, editing and booking are present. | Validate seasonal rules with the product owner. Persist and secure experience bookings and apply the same payment and notification guarantees. Extract destination, language and currency configuration for expansion. |
| NFR-001, NFR-003, NFR-005 | Frontend state and mock operations support navigation. | Add centralized storage and service boundaries, resilient integration adapters and operational monitoring. Design for additional destinations while retaining launch restrictions. |

## Recommended delivery order

1. **Launch blockers** — backend accounts, authorization, secure identity processing, durable storage and server-side listing validation. Add transactional inventory locks and real payment confirmation before accepting reservations.
2. **Launch operations** — bidirectional calendar sync, refund and payout processing, reliable notifications, audit records and admin review of actual evidence. Test failure and recovery paths with provider sandboxes.
3. **Useful screens** — add a calendar connection and sync-health screen, payment failure and retry view, payout statements, account deletion request status, and an admin evidence and decision history panel. Show meaningful empty, loading, offline and expired-session states. These are suggested interfaces for the requirements above.
4. **Expansion** — centralize destination and currency settings, confirm seasonal rules, and extend experience operations once the core booking lifecycle is reliable.

## Decisions to confirm

The SRS records open decisions in D-01–D-11. Prioritize administrator provisioning, payment provider and methods, service fees and payout timing, launch priorities and KPIs, cancellation/dispute/deletion and retention policies, booking and sync rules, and verification review criteria. Confirm the seasonal definitions, experience policy and property-page reference with the product owner. These decisions affect acceptance criteria.

## Error handling

The shared error page provides centered, seasonal styling and recovery actions for 400, 403, 404, 500 and 503 states. Unknown routes and workspace sections show 404, denied workspace access shows 403, and router errors show the matching status or 500. The 400 and 503 views are available for future service responses. A client-side page does not set an HTTP status for a static SPA; configure hosting and backend responses separately for real HTTP errors.

## Acceptance checks to add

- Sign in from two browsers and verify shared state, permission isolation, password reset and account deletion handling.
- Attempt overlapping room and entire-property checkouts concurrently. Only valid inventory should confirm.
- Test external calendar changes in both directions, including failures and recovery.
- Test successful, failed and repeated payment callbacks, cancellation refunds and post-stay net payouts in both currencies.
- Verify flagged identity submissions reach authorized reviewers and sensitive data is inaccessible to other users.
- Open unknown and forbidden routes at desktop and mobile widths, and exercise router error recovery.
