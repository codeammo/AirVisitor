# Air Visitor API

The local API runs separately from Vite and connects to the existing MySQL 8.0 server. Vite forwards `/api` requests to the API on port 3001.

## Local setup

1. Copy `.env.example` to `.env` and set a private database password.
2. In HeidiSQL, replace the password in `database/local/create_app_user.example.sql` and execute it against the MySQL server. This creates a dedicated application account limited to data operations on `airvisitor`; it does not grant schema-changing privileges.
3. Start the API with `npm run dev:api`.
4. Start the frontend with `npm run dev` and open `/api/health` through the Vite origin. A healthy response reports that the database is connected; it never includes credentials.
5. To create or refresh local sample data, run `npm run seed:dev`. It is restricted to a loopback MySQL host and the `airvisitor` database, updates the named seed fixtures, and does not delete records.

If MySQL reports `PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED`, keep `caching_sha2_password` enabled. Configure `DB_SSL_CA` with the trusted MySQL CA file, or `DB_SERVER_PUBLIC_KEY` with a pinned copy of the server RSA public key. Do not turn on unverified public-key retrieval.

Keep `.env` local. Do not use the MySQL root account for the API.

## Authentication routes

- `POST /api/auth/register` validates the submitted account details, hashes the password with Node.js `scrypt`, then creates the user, traveler/host role memberships, and initial session in one database transaction.
- `POST /api/auth/login` verifies the password hash and account state, then issues a database-backed session.
- `GET /api/auth/session` restores the current account from the session cookie and renews its idle expiry.
- `POST /api/auth/mode` switches between traveler and host when the account has the role and the host verification requirement is met.
- `POST /api/auth/logout` revokes the session and clears the cookie.

The opaque session token is sent only as an `HttpOnly`, `SameSite=Lax` cookie. The database stores its SHA-256 hash, not the raw token. Production also marks the cookie `Secure`. Password reset, password changes, profile updates, and administrator provisioning still need their own database-backed flows before authentication is production-ready.

## Local sample accounts

The seed command creates these synthetic accounts, both with password `AirVisitorLocal2026!`:

- Host: `host.seed@airvisitor.test` (marked verified using a clearly labeled synthetic verification record).
- Traveler: `traveler.seed@airvisitor.test`.

It links the host to `Dalawella Coast House`, three private room listings (`Palm Suite`, `Reef Room`, and `Garden Room`), and an entire-property listing linked to those same units. Re-running the command refreshes those fixture records; it does not clean up records or modify unrelated rows.

## Booking inventory

`booking-inventory.ts` confirms an existing pending booking inside a MySQL transaction. It locks the property and the listing's physical units, checks overlapping bookings and availability, writes the booking units, and confirms the booking atomically. Dates use the half-open interval `[check-in, check-out)`. Cancellation releases inventory through the booking status.

All future writers of listing mappings, availability blocks, calendar events, and bookings must acquire the same property lock before changing inventory. Confirmation is an internal operation whose caller must establish payment or request approval. The frontend booking and payment flows are not yet connected to it. The current checkout-hold schema lacks stay dates, so active holds conservatively block their units for all dates until expiry.

Run `npm run verify:booking-inventory` after `npm run seed:dev` to exercise whole-property and room conflicts, independent rooms, adjacent dates, cancellation, and concurrent confirmation. The command uses an isolated synthetic property on local MySQL and removes its records afterward.
