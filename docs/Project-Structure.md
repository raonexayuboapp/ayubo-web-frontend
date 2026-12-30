# Web frontend structure

| Folder | Purpose |
| --- | --- |
| `src/app/` | Next.js routes, layouts and server actions |
| `src/views/` | Customer page content |
| `src/views/admin/` | Individual admin pages |
| `src/components/` | Reusable React components |
| `src/services/` | API access and catalogue requests |
| `src/providers/` | React context providers |
| `src/styles/` | Global styles and theme |
| `src/utils/` | Formatting and shared utilities |
| `src/i18n/` | Locale handling and translated text |

## Editing a page

Open the matching file in `src/views/`, such as `products-page.tsx` or `admin/admin-products-page.tsx`. The corresponding `src/app/` page connects it to its URL.

## Editing a card

Open `src/components/product-card.tsx`, `membership-card.tsx` or `voucher-card.tsx`. Membership and voucher cards share the layout in `offer-card.tsx`.

Admin pages use the shared editor in `src/components/admin/operations.tsx`. Form fields are defined in `src/components/management-fields.tsx`, and available operations are listed in `src/services/operations.ts`.
