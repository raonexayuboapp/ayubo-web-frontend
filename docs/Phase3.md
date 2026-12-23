# Phase 3 | Frontend foundation

The website is a Next.js App Router project with React, strict TypeScript, Tailwind CSS 4, Lucide, React Hook Form and Zod. components.json configures shadcn/ui conventions. The local Button uses Radix Slot and class variants. The logo and tea photograph were copied from the local Flutter assets.

## Local setup

Use Node 24 and npm. Dependencies are already installed in this workspace. For a clean checkout use npm ci. Copy .env.example to .env.local and set AYUBO_API_URL to the PHP API base including /api. The default is http://127.0.0.1:8000/api. Use an isolated PHP environment for testing and HTTPS for remote APIs. Restart Next after changes. Never point a browser-exposed variable at private credentials.

Run npm run dev and open [German](http://localhost:3000/de) or [English](http://localhost:3000/en). The root defaults to German. Change languages from the header. Language is URL-based and does not modify the mobile account preference.

| Route under /de or /en | Current scope |
|---|---|
| / | Branded entry page and navigation |
| /shop | Read-only paginated product names from PHP with empty and failure states |
| /account | Sign-in, current account and sign-out |
| /admin | Role-checked entry page only |

## API and security

src/lib/api.ts validates responses and disables caching. Server actions transport credentials to POST /auth/login. PHP issues the token and determines expiry. Next stores it in a host-only HttpOnly SameSite=Lax cookie with Secure enabled for production. GET /me resolves identity and role on protected requests. POST /auth/logout attempts revocation before removing the local cookie. If revocation fails the page warns that the PHP token may remain active. No passwords or tokens are stored in client JavaScript storage.

Serve production over HTTPS. Preserve Origin and the external Host through the reverse proxy for Next server action checks. Confirm PHP's login rate limiting handles the trusted frontend proxy correctly before public deployment. Every future privileged API call must independently enforce authorization in PHP. No PHP, Flutter or database changes were made.

## Verification

Run npm run lint, npm run typecheck, npm run build and then npm test. Tests start an isolated HTTP fixture and the production frontend on loopback. They cover locale redirects, invalid languages, localized catalogue calls, malformed responses, expired sessions, anonymous admin redirects and customer versus admin access.

No live login or data writes were attempted. Before deployment, verify sign-in, Secure cookie issuance, token expiry, logout revocation, proxy behavior, real bilingual product responses and visual layout on phones and desktops against a staging setup. Product detail, purchasing, registration, wholesale workflows, bookings and admin management are later phases.
