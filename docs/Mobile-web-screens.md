# Flutter and web screen map

The Flutter screens directory contains 28 customer/authentication files and 21 admin files. This map identifies the web destinations and differences. A matching destination does not certify every field, device interaction or write.

| Flutter files (without the screen suffix) | Web destination | Behavior and limits |
| --- | --- | --- |
| auth_gate, login | Account | Server-side session checks, sign-in and protected pages |
| register, verify, forgot_password, reset_password | Register | Registration, verification and recovery steps share a form. The reset code step follows the email request. |
| profile, change_password | Account | Personal information, birthday, language, password and deletion confirmation |
| home, products, product_detail | Home, Shop, Categories and item pages | Search, categories, gallery, variants, discounts, favourites and basket |
| family, membership_plan | Ayubo Family and Account | Plans with inline benefit descriptions, purchases and membership summary |
| gift_vouchers | Gift vouchers | Quantity and claim form. The web cart opens after each addition. |
| vouchers, voucher_detail | Account → Vouchers | Balance, expiry, code, local QR rendering, copy and transaction history |
| loyalty | Account → Loyalty points | Balance and history |
| favourites | Account → Favourites | Product cards, product links and removal |
| notification, notification_detail | Account → Inbox | In-app list, unread filter, older messages, detail and explicit read actions. Flutter device registration, badge acknowledgement and OS push preferences are not replicated. |
| addresses, address_form | Account → Addresses and Checkout | Recipient, company, street, second line, postal code, city, region, country and default flag. PHP handles postal validation. |
| cart, checkout | Cart and Checkout | Edit quantities, remove, select shipping, use membership or up to five voucher codes and wallet selections, review server totals |
| order_placed, payment | Checkout and Orders | Inline order confirmation, receipt for paid orders, browser PayPal approval and capture. Provider settlement was not tested. |
| orders, order_detail | Account → Orders | History and detail summaries, cancellation, payment and receipts. Some API field labels remain in English. |
| Admin menu and 20 related screens/dialogs | Admin Console | See [admin comparison](Admin-parity.md). The hosted menu follows the nine Flutter sections. |

## Website additions

The hosted API does not expose business applications, wholesale quotes, course sessions or booking actions. The B2B registration option and cooking courses section link to contact information. They do not register a wholesale customer, submit an enquiry automatically or reserve seats.

## Verification scope

English desktop and German mobile smoke checks use anonymous requests. The isolated browser tests exercise authenticated actions using a local HTTP fixture. They cannot verify hosted account persistence, payment settlement, email delivery, real voucher redemption or device notification delivery. The route checks do not establish visual equivalence for every state. Language selection in the header switches routes. Saving a profile language is a separate action. Theme preference is browser-local.
