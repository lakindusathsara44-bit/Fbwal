# Fbwal — Secure Authentication

Fbwal supports two independent sign-in methods:
- Email + password accounts managed by Better Auth.
- Facebook OAuth. Users enter Facebook credentials only on Facebook's own sign-in page; Fbwal never receives or stores Facebook passwords.

## Stack
- Frontend: Vite, HTML, CSS, JavaScript
- Authentication: self-managed Better Auth
- Database: Neon PostgreSQL
- Backend: Node.js + Express

## Security controls
- Better Auth hashes local passwords with its built-in scrypt password hashing implementation; raw passwords and reversible hexadecimal password encodings are never stored. The password hash is stored in the account table's `adc` column.
- Password length is 12–128 characters.
- Database-backed rate limiting: email sign-in is limited to 5 requests per minute per source IP; sign-up is limited to 5 per hour per source IP.
- A normalized-email lockout is applied after 5 failed email sign-ins for 15 minutes. A successful sign-in clears the counter.
- OAuth tokens are encrypted at rest by Better Auth.
- Sessions expire after 72 hours (3 days) and do not slide/refresh.
- Better Auth's CSRF and trusted-origin protections remain enabled.
- Server security headers are enabled; database access is server-only.

Rate limits are additional controls, not a substitute for HTTPS, monitoring, abuse detection, and a verified-email workflow.

## Neon database
A dedicated Neon project named **Fbwal** has been provisioned in AWS Singapore (aws-ap-southeast-1) with PostgreSQL 17.

The database schema includes Better Auth's user, session, account, verification, and rateLimit tables, plus login_attempts. The Better Auth user email column is mapped to `user.acd`; the credential password-hash column is mapped to `account.adc`. The lockout table also uses `acd`, containing an HMAC-SHA-256 identifier rather than a plaintext email. The idempotent bootstrap SQL is tracked at db/migrations/001_auth_schema.sql. If the Better Auth version changes its schema, run the official CLI migration and review the schema before applying changes.

## Local setup
1. Use Node.js 20 or newer.
2. Copy .env.example to .env.
3. Set DATABASE_URL to the Neon pooled connection string, BETTER_AUTH_SECRET to a cryptographically random value of at least 32 characters, and the Facebook OAuth app credentials.
4. For local development set BETTER_AUTH_URL=http://localhost:5173.
5. Run npm install.
6. Run npm run db:migrate to let the installed Better Auth CLI verify/update the schema.
7. Run npm run dev.

## Facebook OAuth
Configure the callback URL in Meta:
- Local: http://localhost:5173/api/auth/callback/facebook
- Production: https://YOUR_DOMAIN/api/auth/callback/facebook

The Meta app must request only the permissions needed by the app. Never ask users to type their Facebook password into Fbwal.

## Production checklist
- Use HTTPS and set BETTER_AUTH_URL to the exact canonical origin.
- Store DATABASE_URL, BETTER_AUTH_SECRET, FACEBOOK_CLIENT_ID, and FACEBOOK_CLIENT_SECRET in the hosting provider's secret manager.
- Add the production origin to Better Auth's trusted origins and Meta's valid OAuth redirect URI list.
- Configure email verification and password-reset delivery before relying on email as a verified identity or enabling password reset.
- Add a privacy policy, data-deletion process, monitoring, backups, and restore tests.
- Test registration, sign-in, failed-attempt lockout, unlock after timeout, Facebook OAuth approval/denial, session restoration, logout, and database outage behavior.

This repository is a secure starter implementation, not a claim of independent security certification. Review the deployment and test the full flow before accepting real users.

## Commands
- npm run dev: starts Express and Vite for local development.
- npm run check: runs JavaScript syntax checks.
- npm run build: builds the production frontend.
- npm run db:migrate: runs the Better Auth schema migration.
- npm run db:check: checks the Better Auth schema.