# Fbwal — Secure Facebook Sign-In

A standalone Facebook OAuth application using Better Auth and Neon PostgreSQL.

## Security
- Facebook credentials are entered only on Facebook's own hosted sign-in/consent page.
- This app never collects, logs, or stores Facebook passwords.
- Better Auth handles OAuth callbacks and server-side sessions.
- Neon stores authentication users, linked OAuth accounts, and session records.
- Session lifetime is six hours, with refresh disabled to prevent a sliding session.

## Stack
- Frontend: Vite, HTML, CSS, JavaScript
- Authentication: Better Auth (self-hosted)
- Database: Neon PostgreSQL
- Backend: Node.js + Express

## Setup
1. Use Node.js 20 or newer.
2. Create a Neon PostgreSQL database. Use a connection string with TLS enabled.
3. Create a Meta developer app and enable Facebook Login.
4. Copy .env.example to .env and fill in the server-side secrets. For local development, keep BETTER_AUTH_URL=http://localhost:5173.
5. Run npm install.
6. Run npm run db:migrate to create Better Auth tables.
7. Run npm run dev for local development, or npm run build and npm start for production.

Facebook OAuth callback URL:
- Local: http://localhost:5173/api/auth/callback/facebook
- Production: https://YOUR_DOMAIN/api/auth/callback/facebook

Configure these exact callback URLs in Meta. Set BETTER_AUTH_URL to the app's canonical HTTPS origin in production.

## Environment
See .env.example. Never commit .env, Neon credentials, Meta App Secret, or BETTER_AUTH_SECRET. Never expose the Neon connection string to browser code.

## Six-hour sessions
The server configures a six-hour session lifetime and disables session refresh. Protected backend routes must validate the Better Auth session on every request.

## Production launch requirements
Before public launch, configure HTTPS, exact trusted origins, Meta app review for requested permissions, privacy policy and data-deletion process, rate limiting, monitoring, backups, and restore testing. Test OAuth denial, missing email, expired sessions, logout, and provider outages.

This repository contains a production-oriented starter, not a completed production certification. Review current Better Auth and Meta documentation and validate the deployment before accepting real users.

## Development commands
- `npm run dev`: starts the Express auth backend on port 3000 and Vite frontend on port 5173; Vite proxies `/api/auth` to Express.
- `npm run check`: runs JavaScript syntax checks.
- `npm run build`: builds the static frontend into `dist/`.
- `npm run db:migrate`: creates Better Auth's PostgreSQL tables using the configured server auth file.
