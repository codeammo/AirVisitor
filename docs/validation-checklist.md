# Stage 3 — Validation checklist

Frontend checks use local state. Product and QA review is still required for the roadmap exit gate. Server-side enforcement remains part of backend integration.

## 1. Accounts and access

| Rule | Frontend coverage | Verification |
| --- | --- | --- |
| Required registration fields | Name, email, mobile and password checks | Automated rule tests |
| One account per email or mobile | Case-insensitive email and normalized phone comparison, including Sri Lankan country codes | Automated duplicate tests |
| Password entry | Existing eight-character minimum and confirmation on registration/reset, current password required for changes | Rule tests plus manual form review pending |
| Account activation | Unverified accounts can enter verification; marketplace workspace requires verification | Route checks present, end-to-end review pending |
| Role switching | Verified accounts can switch between traveler and host; co-host requires an accepted invitation | UI and route checks present, end-to-end review pending |
| Property permissions | Ownership or accepted property-specific grant required, with separate messaging, calendar and booking permissions | Automated permission tests |
| Suspended or deactivated accounts | Sign-in leads to account status guidance | Manual review pending |

Run `node --test tests/account-access.test.mjs` with Node 24 to check the pure rules.

### Decisions and backend work

- Confirm the password policy and account activation criteria with Product. Eight characters is the existing frontend minimum.
- Persist unique identities and enforce permissions on every API request. Hash passwords and use secure sessions and reset tokens.
- Define administrator provisioning and account recovery policies before production.
- Complete responsive and end-to-end acceptance checks with QA.

## 2. Listings and geography

| Rule | Frontend coverage | Verification |
| --- | --- | --- |
| Required content | Property type, name, description, location, cover photos and house rules | Automated rule tests |
| Geography | Galle, Matara and Hambantota; map pin inside the illustrated province and consistent with the selected district | Automated map tests |
| Inventory and pricing | At least one booking option, valid room types and unique IDs, guest limits and positive rates with cent precision | Automated rule tests |
| Availability and refunds | Valid calendar dates and supported refund options | Automated rule tests |
| Publication | Validate on publish and when restoring visibility; drafts may remain incomplete | State checks present, end-to-end review pending |

Run `node --test tests/listing-validation.test.mjs`.

The map uses an illustrated outline and nearest-town district estimates. Production must validate real coordinates against authoritative district boundaries on the server. Product and QA should review the boundary data and publication scenarios.

## 3. Booking and inventory

| Rule | Frontend coverage | Verification |
| --- | --- | --- |
| Dates and guests | Calendar-valid dates, check-in not in the past, later check-out, positive whole-number guest count within capacity | Automated rule tests |
| Unit selection | Valid unique room IDs; entire-property selection cannot be combined with rooms | Automated rule tests |
| Availability | Manual and synced calendar blocks, confirmed reservations, and active checkout holds are checked for the stay dates | Automated rule tests |
| Linked inventory | Entire-property bookings conflict with all rooms; matching room bookings conflict; separate rooms remain available | Automated rule tests |
| Request flow | Requests require a valid available selection; host approval rechecks availability; checkout rechecks again | State checks present, end-to-end review pending |
| Checkout hold | Local hold has a ten-minute expiry and is checked again before the simulated payment completes | Frontend simulation, end-to-end review pending |

Run `node --test tests/booking-rules.test.mjs`.

The frontend simulation cannot lock inventory between travelers or external calendar updates. Backend integration must use transactional holds and atomic booking confirmation, then test simultaneous checkout attempts and linked rooms.

## 4. Payments and cancellations

| Rule | Frontend coverage | Verification |
| --- | --- | --- |
| Amounts | Shared cent rounding for booking totals and payout calculations; invalid or non-positive payment amounts are rejected | Automated rule tests |
| Checkout preflight | Payment requires an active hold, available inventory, current host approval and an available experience | Automated rule tests plus checkout state review |
| Payment outcome | Simulated pending and failed payments do not confirm a booking; availability is checked again before success | State checks present, end-to-end review pending |
| Cancellation and refund | Cancellation requires a confirmed payment; the existing refund window is applied and a refund record links to its original payment | Automated rule tests plus manual flow review pending |
| Payout display | Fee and net are shown only when a valid fee record exists; payout timing remains unset until policy is agreed | Automated rule tests |

Run `node --test tests/payment-rules.test.mjs`.

Gateway authorization/capture, actual refund execution, currency conversion, payout fees and payout timing still require backend and Product decisions. The current EUR amount display uses the existing demo conversion and is not a live exchange rate.

## 5. Verification and moderation

| Rule | Frontend coverage | Verification |
| --- | --- | --- |
| Identity submission | NIC or passport, document number, allowed file types, 10 MB document limit, selfie image and 5 MB limit | Automated rule tests and form validation |
| Mobile OTP | A code must be requested and the entered value must contain six digits | Automated format tests; delivery and code verification need an OTP provider |
| Review transitions | A new submission can start only from Not started; pending cases cannot be resubmitted or decided twice | Automated rule tests plus manual status review |
| Reviewer decision | Admin-only approval or rejection of a pending case with a reason up to 500 characters; decision time is recorded in local activity | Automated rule tests and admin flow review |
| Marketplace access | Host and co-host mode and protected actions require a verified active account | Automated gate tests plus route review |
| Content moderation | Admins can remove listings and experiences with a reason; removed items disappear from traveler discovery and cannot be republished | Automated rule tests and admin flow review |

Run `node --test tests/review-rules.test.mjs`.

The OTP, identity check, and evidence previews are still simulated. Uploaded identity evidence is not retained for a real reviewer. Production needs verified OTP delivery, a secure identity provider or protected evidence storage, reviewer authorization, encrypted records, audit persistence, retention rules, and server-side access checks. Moderation changes are currently held in browser state and need durable server records.

## 6. Messaging and reviews

| Rule | Frontend coverage | Verification |
| --- | --- | --- |
| Traveler conversation access | Verified travelers can message published properties or a property connected to their booking; self-owned listings are blocked | Automated rule tests and state checks |
| Host reply access | Reply requires the property’s messaging permission and a guest-started thread; request replies require booking-handling permission | Automated rule tests and state checks |
| Message content | Traveler, host and booking-request messages must contain text and are limited to 2,000 characters | Automated rule tests and form limits |
| Message feedback | Successful local sends show confirmation; invalid or unavailable sends remain in the form with an error | UI flow review pending |
| Review eligibility | Verified account, own completed non-cancelled stay, 1–5 whole-star rating, non-empty review up to 2,000 characters | Automated rule tests and state checks |
| Duplicate review | One review per stay; completed review is shown as submitted and cannot be posted again | State check present, end-to-end review pending |

Run `node --test tests/communication-rules.test.mjs`.

Messages and reviews currently use browser state. Production needs server-side participant and permission checks, durable storage, delivery/read status, abuse reporting and moderation, and notification delivery. Review creation and duplicate prevention must be atomic on the server.
