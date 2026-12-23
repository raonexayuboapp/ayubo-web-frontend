# Ayubo frontend

This repository contains the Next.js App Router application, React components, TypeScript, Tailwind styling, images, localized storefront, forms, administration and frontend tests. No PHP or MySQL installation is required in the web project. API access is server-side REST over HTTP or HTTPS. The service can be hosted anywhere independently.

## Setup

Use Node 24 and npm. From this directory in PowerShell run the following commands.

    npm ci
    Copy-Item .env.example .env.local
    npm run dev

Set AYUBO_API_URL in .env.local to the PHP REST base including /api. The local default is http://127.0.0.1:8000/api. Remote hosts must use HTTPS. Set AYUBO_CONTACT_EMAIL to the public support address. Restart after configuration changes. Never put database passwords or provider credentials here.

Visit /de or /en on http://localhost:3000. Other paths under each language include /shop, /categories, /cart, /checkout, /courses, /trade, /register, /account, /membership, /gifts and /admin. Sign in through /account. PHP validates the user, business approval and admin role. The browser receives an HttpOnly session cookie. Public browsing tolerates a missing API with localized unavailable states.

## Quality checks and production

    npm run lint
    npm run typecheck
    npm run build
    npm test
    npm start

The default tests use an isolated API fixture after the production build. Set BROWSER_TEST=1 to include installed Chrome. For the read-only production-server REST smoke test provide a loopback AYUBO_API_URL with a published item and run node --test tests/rest.test.mjs. Optional QA_CUSTOMER_TOKEN and QA_ADMIN_TOKEN enable authenticated browser checks. QA_RETAIL_CART=1 additionally requires a stocked test basket and valid shipping address. Use disposable test tokens only and never commit them.

Deploy the production server behind HTTPS. Preserve Host and Origin for Next server actions. Configure a trusted PHP API origin and do not cache private responses at the proxy. PHP owns settlement, pricing and authorization. Keep the Node server running for server actions, session handling and receipt downloads.

The admin overview manages B2B decisions, tiers and course sessions. Other resources have a selectable operation, record ID, filter or data fields and advanced JSON for nested changes. Monetary fields ending in _cents use minor units. Prices for wholesale tiers are entered net in major units. Check live provider credentials, media, translations, contact details and policy content before launch. The historical documents in docs predate the integrated checkout and admin work.

## Hosted mobile API

Start the production build in PowerShell after running `npm run build`. Stop any previous preview before rebuilding.

    $env:AYUBO_API_URL = "https://ayubo.eu/api"
    npm start -- -H 127.0.0.1 -p 3001

This address automatically selects the mobile API. For a compatible staging host set `AYUBO_API_PROFILE=mobile` as well. The hosted API uses GET for checkout preview and reports order and product totals through admin list metadata. The PHP service assigns its own app channel to checkout. It does not provide web commerce reports, course booking, wholesale applications or discount previews. Course and wholesale pages direct users to contact the store.

To check public pages while the preview runs, open a second PowerShell session here.

    $env:TEST_SITE_URL = "http://127.0.0.1:3001"
    $env:AYUBO_API_URL = "https://ayubo.eu/api"
    node tests/public-smoke.mjs

Use the following isolated test for admin and checkout. It starts its own local API fixture and requires Chrome.

    $env:AYUBO_API_PROFILE = "mobile"
    npm test
    Remove-Item Env:AYUBO_API_PROFILE

Avoid running live checkout or admin write tests against production. Even signing in can create or update authentication records.
