# Phase 4 | Public storefront

The Next.js frontend now supports both /de and /en. PHP remains the source of product, pricing, availability and basket data. No SQL, database, PHP or Flutter changes were made.

## Pages and behavior

| Path after the language code | Function |
|---|---|
| / | Manual image carousel, categories, new arrivals, best sellers, special offers, membership and gift links, course and wholesale information, brand story and footer |
| /categories | Localized active category tree, grouped by parent |
| /shop | Search, category, offers, sort order and paginated results. Filters live in the URL. Changing language retains the query. |
| /shop/{id} | Published product images, description, ingredients, allergens, variant selection, SKU, VAT rate, price, availability and related items from its first category |
| /membership and /gifts | Plans and gift amounts from the corresponding public endpoints |
| /cart | Sign-in prompt or signed-in basket lines and PHP subtotal |

Search and filter requests pass only search, category_id, sort, offers and page to PHP alongside lang and per_page. Search is limited to 100 characters. The public catalogue shows retail amounts returned by PHP. No client-side wholesale or membership price calculations are performed. Missing images use a leaf placeholder.

The add action reads the HttpOnly session cookie on the server and posts only variant_id and quantity to /cart/items. PHP enforces the actual stock and purchasing rules. A failed or ambiguous request is never automatically replayed. Course variants cannot be added through the retail form. Checkout and basket editing belong to the transaction phase.

## Run and verify

From the workspace, use npm ci for a clean install and npm run dev for development. Copy .env.example to .env.local for local configuration. Set AYUBO_API_URL to the PHP base including /api and AYUBO_CONTACT_EMAIL to the approved public contact address. Restart after environment changes. Never use a production account for automated checks.

Run npm run build before npm test. Set BROWSER_TEST=1 to include the headless Chrome journey. Tests use two loopback servers, synthetic API responses and an isolated browser context. Also run npm run lint and npm run typecheck. For staging, verify real translation fallback, media URLs, tax and discount display, invalid sessions, unavailable stock, cart synchronization with Flutter and mobile layout.

## Scope and limitations

- There is no dedicated featured-products flag in the reviewed public API. The homepage uses a clearly labeled offers section when PHP returns promotions. Empty product sections are omitted.
- Course bookings and wholesale applications are informational only until their PHP workflows exist. No unsupported newsletter, review submissions or fabricated testimonials were added.
- Without a configured public email the footer reports unavailable contact details. No address was inferred from customer records.
- The frontend does not serve a copy of the SQL export. An unavailable API results in localized error states. Live PHP integration and production media require staging verification.

