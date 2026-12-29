# Ayubo admin feature comparison

Reference review on 18 December 2026 covered all 21 Flutter admin screen and dialog files under `lib/screens`, the home header, image manager, receipt helper, REST client, mobile PHP routes and services, SQL exports and existing Next.js dashboard. The screen names below omit the common `admin_` prefix and `.dart` extension.

## Current hosted API review

The screen checklist below records the earlier website baseline. For the hosted mobile API, 70 of the 72 entries in the admin route list match PHP methods and paths. The two commerce entries are web extensions. The hosted overview uses order and product totals. The separate server discount preview is also absent. Product discount editing remains available.

| Mobile area | Existing website capabilities | Current changes and limits |
| --- | --- | --- |
| Menu and dashboard | Role checks, section search and totals | Sticky desktop navigation and automatic hosted list loading |
| Users and membership details | Account status, roles, member and credit controls | Search and sort returned rows |
| Products, categories and images | Localized editors, variants, image ordering and archive actions | Table navigation and filtering. No hosted discount preview |
| Inventory and movement history | Locations, receiving, adjustment, count and history | Location list opens directly. Variant actions still need a variant |
| Membership plans and tax rates | Benefits, translations, availability and validity dates | Search and sort loaded plans and tax rates |
| Shipping and rates | Method and rate forms, country groups and range gaps | Retained nested rate actions |
| Orders, details and refunds | Notes, receipts, status, payments, parcels, refunds and voucher actions | Separate React keys for delivery and editing |
| Voucher lists, issue, detail and amounts | Owner, cancellation, expiry, balances and sale settings | State column and sorting |
| Notifications | Recipients, drafts, bilingual preview and send | Existing composer retained |

Sorting and quick search operate on the current page. Use server filters for the full collection. Browser tests use isolated API responses for authenticated operations. Live checks used only anonymous GET requests. No production writes or authenticated persistence were tested. The PHP and database checks in the historical report below were not repeated.

## Screen checklist

“Existing” describes the website before this pass. “Partial” means the core API existed, but a step, guard or editor was missing. “Different” identifies a browser interaction or a data contract that needed attention. Tests of writes used isolated responses or mock database objects.

| Flutter reference | Existing website | Website after this pass |
| --- | --- | --- |
| menu_screen | Existing admin role gate, sidebar, overview, account entry and section search | Retained. Section navigation includes the existing website-only commerce overview. A back control returns from linked actions. |
| users_screen | Existing search and page fields | Added paging controls for results with pagination metadata. Own-account edits are hidden in lists. |
| user_details_screen | Partial. Roles, enable/disable, membership details and status changes were separate operations | Link the customer to membership, spendable credit and permitted transitions. Prevent editing own account or membership and enabling an unverified address. Account disable still uses PHP session revocation. |
| products_screen | Existing search, types, category/status filters, details, edit and delete | Added easier paging, record-aware confirmations and access to variant stock from product detail. Existing PHP determines deletion versus archiving. |
| product_form_screen | Partial. Bilingual names, descriptions, ingredients, allergens, SEO, categories, images, SKUs, EANs, pack sizes, activity, variant prices and discounts were available | Added main image and removal controls, availability and reservation counts, decimal money entry and server-calculated discount preview. Load current data before editing. Existing variants can be deactivated. |
| categories_screen | Existing list, counts, edit and delete | Retained with details loaded before editing. PHP still checks parent and deletion constraints. |
| category_form_screen | Existing bilingual editor, parent, slug, ordering, active state and image selection | Improved clearing and existing-record handling. German is the API fallback. English and German content can be edited together. |
| stock_screen | Partial. Receive, adjust, count and location creation required separate navigation | Open from product details, review balances/totals and select receive, adjust, count or new location. Comma decimals are normalized. Existing PHP checks reservations, precision and stock eligibility. |
| stock_history_screen | Partial. History required entering a variant ID | Open movement history for the selected variant, with reason, location, delta and time from PHP. |
| tax_rates_screen | Existing creation and end date controls | Show historical rates by default. Set or clear the end date. The existing API requires a new rate to change country or percentage. |
| membership_plans_screen | Existing plan list, detail, edit and activation | Preserved. A plan can be disabled while existing members retain their benefits. |
| membership_plan_form_screen | Partial. Benefit replacement reordered benefits by kind. Legacy German data was separate | Move credit, discount and translated perks up or down. Preserve perk codes and submitted order, support up to 20 rows and synchronize legacy fields from German. Price and credit accept euro input. |
| shipping_screen | Partial. Methods and rate actions existed separately | Open rates within country/currency groups, inspect uncovered ranges, edit or delete the selected rate, translate returned min/max fields to gross input fields and enter decimal prices. |
| vouchers_screen | Existing search, state, kind, page and detail | Added linked actions based on the selected voucher and paging controls. |
| voucher_detail_screen | Partial. Ledger, assignment, expiry and cancellation required individual actions | Display balance and state with expiry, owner and cancellation actions. Exclude cancelled and restricted credit actions as applicable. PHP validates ownership, balance and expiry. |
| voucher_issue_screen | Partial. Issue by owner email, value, quantity and note supported. No explicit never-expire choice in the standard issue form | Supports shop default, a chosen date or explicit no expiry. Decimal entry converts to integer cents. Issued codes are delivered through the existing backend. |
| voucher_amounts_screen | Existing bilingual names, creation and on-sale toggle | Added decimal entry and amount limits. Existing amounts use the variant ID and the sale toggle. |
| orders_screen | Existing search, order/payment filters, detail | Added payment choices, amount, customer, currency and paging. |
| order_detail_screen | Partial. Notes, payments, cancellation, status, shipments, payments, voucher actions and receipts were separate. Admin PDF route recursed | Added contextual actions, parcel links, refund history, receipt authorization fix and language forwarding. Existing detail includes customer, addresses, line items, taxes, payments, parcels and history. Code viewing remains an explicit audited request. |
| refund_dialog | Partial. Full, partial and restock controls could conflict | PHP provides a refundable amount. Full refund hides partial amount, partial hides restock. Existing PHP rechecks real payments, refund limits and settlement. |
| notifications_screen | Partial. Search, drafts, history, recipient IDs, bilingual content, delete and send existed separately | Save or update drafts, review both languages and selected or all-eligible counts, confirm and send. Retry a saved draft if sending fails. Sending uses the existing notification APIs. |

## Backend and compatibility

The original mobile route inventory contains 71 admin method/path combinations. Web access uses the REST operation list and a dedicated receipt handler. Two pre-existing commerce routes support wholesale and courses. The new admin-only `POST /api/admin/products/discount-preview` uses the existing PHP validator and pricing calculation for unsaved inputs. It does not persist a product or promotion.

Order details now include successful refunds and `admin.workflow`. Membership details include `allowed_statuses`. The PHP controller rejects self-membership changes and unverified activation. Deployment should include the updated website backend and frontend together. No mobile source or database change is required.

## Verification and limits

- PHP feature suite and order workflow unit test passed with 141 tests and 865 assertions. The permission matrix covers guest and customer denial on all 74 website admin routes. These tests use mock database connections.
- Production Next.js build, lint and all six frontend test results passed. The Chrome test uses a loopback fixture and checks request bodies, action navigation, translations, receipts, preview, roles, account flows, storefront, retail basket and wholesale selection. The mock upload checks multipart transport only.
- Live read-only checks matched product links in both languages and verified guest denial on admin routes. Read-only MySQL transactions loaded product, category, plan, order and voucher lists and detail responses. The PHP receipt service rendered distinct English and German PDFs in memory, with valid file headers and end markers. The schema fingerprint matched before and after. No migrations or live record writes were performed.
- Flutter source, test and package-file checksums matched across 131 files. The supplied SQL export checksum matched. Only the website folders were edited.
- The web UI uses forms, record cards, explicit filters and paging instead of Flutter dialogs, device pickers and infinite scrolling. Administrative labels and some server error messages remain in English in the German interface. Translatable content uses the language fields supported by the mobile APIs. Shipping method names, stock location names and media alt text have one shared field.
- No feature was identified that requires a new table or column. Live persistence, provider refunds, real payment changes, stock adjustments, device delivery, uploaded files and delivery of voucher emails were deliberately excluded. Route coverage and simulated writes cannot certify those live side effects.
