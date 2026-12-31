import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "playwright-core";

test("production frontend with isolated PHP contract responses", async (t) => {
  const mobile = process.env.AYUBO_API_PROFILE === "mobile";
  const seen = [];
  let productQuery, profilePatch, registration;
  const queries = [],
    writes = [];
  let added = null,
    shippingAddress = null;
  const initialMessages = () => [
    { id: 2, title: "New delivery", message: "On the way", read_at: null },
    {
      id: 1,
      title: "Welcome",
      message: "Welcome to Ayubo",
      read_at: "2026-12-20 10:00:00",
    },
  ];
  let walletMode = false;
  let messages = initialMessages(),
    acknowledged = 0;
  const api = createServer(async (req, res) => {
    res.setHeader("Content-Type", "application/json");
    const url = new URL(req.url, "http://localhost");
    const send = (data) => res.end(JSON.stringify({ status: "ok", data }));
    if (mobile) {
      seen.push(req.method + " " + url.pathname);
      if (url.pathname === "/api/profile") {
        const user = {
          first_name: "Anna",
          last_name: "Meyer",
          email: "customer@example.test",
          mobile_number: "+49123456789",
          birthday: "1990-05-04",
          preferred_language: "de",
        };
        if (req.method === "PATCH") {
          let body = "";
          for await (const chunk of req) body += chunk;
          profilePatch = JSON.parse(body);
          return send({ user: { ...user, ...profilePatch } });
        }
        if (req.method === "DELETE") return send({});
        return send({ user });
      }
      if (url.pathname === "/api/admin/categories")
        return send({ categories: [{ id: 4, name: "Spices" }] });
      if (url.pathname === "/api/admin/products") {
        productQuery = url.searchParams;
        return send({
          meta: { total: 37 },
          products: [
            { id: 11, name: "Tea", status: "published" },
            { id: 2, name: "Cinnamon", status: "draft" },
          ],
        });
      }
      if (url.pathname === "/api/admin/orders")
        return send({ meta: { total: 37 }, orders: [], products: [] });
      const voucher = {
        id: 8,
        state: "active",
        balance_cents: 1500,
        currency: "EUR",
        suffix: "5678",
      };
      if (walletMode && url.pathname === "/api/vouchers") {
        const page = Number(url.searchParams.get("page") ?? 1);
        return send({
          vouchers:
            page === 1
              ? [
                  {
                    ...voucher,
                    expires_at: "2028-06-15 23:59:59",
                    original_cents: 2000,
                    kind: "gift_voucher",
                  },
                  {
                    id: 9,
                    kind: "gift_voucher",
                    state: "used",
                    currency: "EUR",
                    balance_cents: 0,
                    original_cents: 3000,
                    suffix: "USED",
                    expires_at: "2028-10-01 23:59:59",
                  },
                ]
              : [
                  {
                    id: 10,
                    kind: "gift_voucher",
                    state: "active",
                    currency: "EUR",
                    balance_cents: 500,
                    original_cents: 500,
                    suffix: "MORE",
                  },
                  {
                    id: 11,
                    kind: "gift_voucher",
                    state: "expired",
                    currency: "EUR",
                    balance_cents: 1200,
                    original_cents: 1200,
                    suffix: "OLD",
                    expires_at: "2025-10-01 23:59:59",
                  },
                  {
                    id: 12,
                    kind: "membership_credit",
                    state: "active",
                    currency: "EUR",
                    balance_cents: 700,
                    original_cents: 1000,
                    suffix: "CRED",
                  },
                ],
          meta: { total_pages: 2, total: 5, page },
        });
      }
      if (["/api/vouchers", "/api/checkout/vouchers"].includes(url.pathname))
        return send({ vouchers: [voucher] });
      if (url.pathname === "/api/vouchers/8")
        return send({
          voucher: { ...voucher, qr_payload: "AYV:TEST5678", code: "TEST5678" },
        });
      const unreadCount = () => messages.filter((m) => !m.read_at).length;
      const badgeCount = () =>
        messages.filter((m) => !m.read_at && m.id > acknowledged).length;
      if (url.pathname === "/api/notifications/unread")
        return send({ unread: unreadCount(), badge: badgeCount() });
      if (url.pathname === "/api/notifications/acknowledge") {
        let body = "";
        for await (const chunk of req) body += chunk;
        acknowledged = Math.max(acknowledged, JSON.parse(body).through_id);
        return send({ badge: badgeCount() });
      }
      if (url.pathname === "/api/notifications")
        return send({
          items:
            url.searchParams.get("unread") === "1"
              ? messages.filter((m) => !m.read_at)
              : messages,
          unread: unreadCount(),
        });
      if (
        url.pathname === "/api/notifications/read-all" ||
        /^\/api\/notifications\/\d+\/read$/.test(url.pathname)
      ) {
        const id = Number(url.pathname.split("/")[3]);
        messages = messages.map((m) =>
          !id || m.id === id ? { ...m, read_at: "2026-12-31 10:00:00" } : m,
        );
        return send({ unread: unreadCount() });
      }
      if (/^\/api\/notifications\/\d+$/.test(url.pathname)) {
        const message = messages.find(
          (m) => m.id === Number(url.pathname.split("/")[3]),
        );
        return send({
          ...message,
          message:
            message?.id === 2 ? "Your parcel has shipped" : message?.message,
        });
      }
      if (url.pathname === "/api/loyalty")
        return send({ balance: 135, transactions: [] });
      if (url.pathname === "/api/favourites")
        return send({
          products: [{ id: 8, name: "Ceylon tea", in_stock: true }],
        });
      if (
        url.pathname === "/api/checkout/preview" &&
        url.searchParams.get("voucher_ids") === "8" &&
        url.searchParams.get("voucher_codes") === "ONE,TWO"
      )
        return send({
          preview: {
            can_checkout: true,
            voucher: {
              available: true,
              pricing: { total_cents: 500, pay_cents: 0 },
            },
          },
        });
      if (
        url.pathname === "/api/addresses" ||
        url.pathname === "/api/addresses/1"
      ) {
        if (req.method === "GET")
          return send({ addresses: shippingAddress ? [shippingAddress] : [] });
        if (req.method === "DELETE") {
          shippingAddress = null;
          return send({});
        }
        let body = "";
        for await (const chunk of req) body += chunk;
        shippingAddress = { ...JSON.parse(body), id: 1, is_default: true };
        return send({ address: shippingAddress });
      }
      if (url.pathname === "/api/shipping/quote")
        return send({
          quote: { currency: "EUR", requires_shipping: false, options: [] },
        });
      if (
        url.pathname === "/api/checkout/preview" &&
        req.method === "GET" &&
        url.searchParams.get("payment_source") === "transaction"
      )
        return send({
          preview: {
            can_checkout: true,
            standalone: { total_cents: 500, pay_cents: 500 },
          },
        });
    }
    if (url.pathname.startsWith("/api/auth/")) {
      let raw = "";
      for await (const part of req) raw += part;
      const input = JSON.parse(raw);
      if (input.email !== "test@example.test")
        return res.writeHead(422).end("{}");
      if (url.pathname.endsWith("/register")) registration = input;
      if (input.code && input.code !== "012345")
        return res.writeHead(400).end("{}");
      if (url.pathname.endsWith("/login")) return res.writeHead(401).end("{}");
      return send({});
    }
    if (url.pathname === "/api/admin/orders/9/receipt") {
      if (req.headers.authorization !== "Bearer admin")
        return res.writeHead(403).end();
      res.setHeader("Content-Type", "application/pdf");
      return res.end("%PDF-" + req.headers["accept-language"]);
    }
    if (url.pathname === "/api/admin/products/discount-preview") {
      if (req.headers.authorization !== "Bearer admin")
        return res.writeHead(403).end();
      return send({ price_cents: 448 });
    }
    if (url.pathname.startsWith("/api/admin/") && req.method !== "GET") {
      if (req.headers.authorization !== "Bearer admin")
        return res.writeHead(403).end();
      let body = "";
      for await (const chunk of req) body += chunk;
      writes.push({
        path: url.pathname,
        body: req.headers["content-type"]?.startsWith("multipart/")
          ? { uploaded: body.includes("sample.png") }
          : JSON.parse(body || "{}"),
      });
      return send({ id: 8 });
    }
    const route = url.pathname.replace("/api/admin/", "");
    const resources = {
      orders: { orders: [{ id: 9, number: "AYO-9", status: "processing" }] },
      "orders/9": {
        order: {
          id: 9,
          number: "AYO-9",
          currency: "EUR",
          status: "processing",
          payment_status: "paid",
        },
        admin: {
          workflow: {
            can_ship: true,
            next_status: "delivered",
            refundable_cents: 3000,
          },
          shipments: [{ id: 11, status: "shipped", carrier: "UK" }],
        },
      },
      "users/4": {
        user: { id: 4, email: "sample@example.test", customer_id: 2 },
      },
      users: {
        users: [
          { id: 3, email: "admin@example.test" },
          { id: 4, email: "sample@example.test" },
        ],
      },
      memberships: { memberships: [{ id: 5, customer_id: 2 }] },
      "memberships/5": {
        membership: {
          id: 5,
          status: "active",
          customer_email: "sample@example.test",
          plan_name: "Family",
          credit: { spendable_cents: 2500 },
          allowed_statuses: ["paused", "cancelled"],
        },
      },
      "variants/31/stock": {
        variant: { variant_id: 31, sku: "LEAF" },
        balances: [],
      },
      "notifications/customers": { count: 23 },
      "shipping-methods": {
        methods: [
          {
            id: 3,
            name: "Local",
            countries: [
              {
                country_code: "DE",
                currency: "EUR",
                rates: [
                  { id: 7, min_cents: 100, max_cents: 3000, price_cents: 200 },
                ],
              },
            ],
          },
        ],
      },
      "vouchers/4": {
        voucher: {
          id: 4,
          kind: "issued",
          state: "active",
          balance_cents: 2000,
          currency: "EUR",
        },
      },
      vouchers: { vouchers: [{ id: 4 }] },
    };
    if (resources[route]) return send(resources[route]);
    if (url.pathname === "/api/admin/products")
      return send({ products: [{ id: 8, name: "Tea" }] });
    if (url.pathname === "/api/admin/products/8")
      return send({
        product: {
          id: 8,
          slug: "tea",
          product_type: "physical",
          images: [{ id: 6 }, { id: 8 }],
          tax_rate_id: 1,
          translations: {
            de: { name: "Tee", seo_title: "Grüner Tee" },
            en: { name: "Tea", ingredients: "Leaves" },
          },
          variants: [{ id: 31, sku: "LEAF", price_cents: 500, active: true }],
        },
      });
    const card = {
      name: "Fixture-" + url.searchParams.get("lang"),
      id: 20,
      price_cents: 600,
      original_price_cents: 700,
      currency: "EUR",
      in_stock: true,
    };
    const category = {
      id: 12,
      name: "Pantry",
      children: [{ id: 13, name: "Herbs", children: [] }],
    };
    if (url.pathname === "/api/categories")
      return send({ categories: [category] });
    if (url.pathname === "/api/products/best-sellers")
      return send({ products: [card] });
    if (url.pathname === "/api/products/20")
      return send({
        product: {
          ...card,
          product_type: "physical",
          tax_rate_percent: 7,
          images: [],
          categories: [category],
          description: "Test description",
          variants: [
            { ...card, id: 31, sku: "A", pack_quantity: 50, unit: "g" },
            {
              ...card,
              id: 32,
              sku: "B",
              pack_quantity: 100,
              unit: "g",
              price_cents: 990,
            },
            { ...card, id: 33, sku: "C", in_stock: false },
          ],
        },
      });
    if (url.pathname === "/api/products/99") return res.writeHead(404).end();
    if (url.pathname === "/api/products") {
      queries.push(url.searchParams);
      if (url.searchParams.get("page") === "2") return res.end("{}");
      return send({
        products: [card, { ...card, id: 21, name: "Related product" }],
        meta: { total_pages: 2, total: 14 },
      });
    }
    if (
      url.pathname === "/api/cart/items" &&
      req.method === "POST" &&
      req.headers.authorization === "Bearer customer"
    ) {
      let body = "";
      for await (const chunk of req) body += chunk;
      added = JSON.parse(body);
      return send({ cart: { items: [added] } });
    }
    if (
      url.pathname === "/api/cart" &&
      req.headers.authorization === "Bearer customer"
    ) {
      return send({
        cart: {
          currency: "EUR",
          items: added
            ? [
                {
                  id: 1,
                  name: "Cart item",
                  quantity: added.quantity,
                  line_total_cents: 1980,
                },
              ]
            : [],
          totals: { subtotal_cents: added ? 1980 : 0 },
        },
      });
    }
    const option = {
      name: "Test option",
      price_cents: 1500,
      currency: "EUR",
      variant_id: 31,
    };
    if (url.pathname === "/api/gift-vouchers")
      return send({ amounts: [option] });
    if (url.pathname === "/api/membership-plans") {
      const status = req.headers.authorization?.slice(7);
      const member = [
        "active",
        "paused",
        "inactive",
        "expired",
        "cancelled",
        "unknown",
      ].includes(status);
      return send({
        plans: [{ ...option, id: 7, credit_cents: 1500, discount_percent: 10 }],
        membership: member
          ? {
              plan_id: 7,
              status,
              member_number: "TEST-0042",
              credit_cents: 700,
              discount_percent: 10,
              expires_at: "2031-05-12",
            }
          : null,
      });
    }
    if (req.headers.authorization === "Bearer customer") {
      if (url.pathname === "/api/vouchers/claim" && req.method === "POST") {
        let body = "";
        for await (const chunk of req) body += chunk;
        if (JSON.parse(body).code !== "TEST-CODE") {
          res.writeHead(422);
          return res.end(
            JSON.stringify({ errors: { code: "Invalid voucher code" } }),
          );
        }
        return send({ claimed: true, voucher_id: 2, balance_cents: 1375 });
      }
      if (url.pathname === "/api/loyalty")
        return send({ balance: 135, transactions: [] });
      if (url.pathname === "/api/vouchers")
        return send({
          vouchers: [
            {
              id: 1,
              balance_cents: 700,
              kind: "membership_credit",
              state: "active",
            },
          ],
        });
    }
    if (url.pathname === "/api/business/accounts")
      return send({
        accounts: [
          {
            id: 4,
            company_name: "Tea shop",
            status: "approved",
            tiers: [
              {
                variant_id: 32,
                product_id: 1,
                sku: "TEA",
                name: "Tea",
                minimum_quantity: 10,
                currency: "EUR",
                cents: 600,
              },
            ],
          },
        ],
      });
    if (url.pathname === "/api/admin/commerce")
      return send({
        summary: { orders: 3 },
        sales: [{ volume: 2, currency: "EUR", cents: 1200 }],
        companies: [{ id: 4, company_name: "Tea shop", status: "approved" }],
        variants: [{ id: 32, sku: "TEA", currency: "EUR" }],
      });
    if (url.pathname === "/api/me") {
      const role = req.headers.authorization?.slice(7);
      if (["customer", "admin"].includes(role))
        return send({ user: { role, email: role + "@example.test" } });
    }
    res.writeHead(401).end();
  });
  api.listen(0, "127.0.0.1");
  await once(api, "listening");
  t.after(() => api.close());
  const port = 32000 + Math.floor(Math.random() * 10000);
  const server = spawn(
    process.execPath,
    [
      "node_modules/next/dist/bin/next",
      "start",
      "-H",
      "127.0.0.1",
      "-p",
      String(port),
    ],
    {
      windowsHide: true,
      stdio: "inherit",
      env: {
        ...process.env,
        NEXT_TELEMETRY_DISABLED: "1",
        AYUBO_API_URL: "http://127.0.0.1:" + api.address().port + "/api",
      },
    },
  );
  t.after(() => server.kill());
  const get = (path, token = "") =>
    fetch("http://127.0.0.1:" + port + path, {
      redirect: "manual",
      headers: { cookie: "ayubo_session=" + token },
    });
  for (let n = 0; n < 100; n++) {
    if (server.exitCode !== null) throw Error("Next server exited");
    if (await get("/").catch(() => null)) break;
    await delay(150);
  }
  if (mobile) {
    await t.test(
      "inbox badge and individual read status in Chrome",
      async () => {
        const browser = await chromium.launch({
          channel: "chrome",
          headless: true,
        });
        try {
          const base = "http://127.0.0.1:" + port,
            page = await browser.newPage({
              viewport: { width: 375, height: 812 },
            });
          page.setDefaultTimeout(8000);
          await page
            .context()
            .addCookies([
              { name: "ayubo_session", value: "customer", url: base },
            ]);
          await page.goto(base + "/en/account", { waitUntil: "networkidle" });
          const bell = page.locator('header a[href*="tab=notifications"]'),
            panel = page.locator("#profile-panel");
          await bell.getByText("1", { exact: true }).waitFor();
          await bell.click();
          await panel.getByText("New delivery", { exact: true }).waitFor();
          await bell
            .getByText("1", { exact: true })
            .waitFor({ state: "hidden" });
          assert.equal(acknowledged, 2);
          assert.equal(messages[0].read_at, null);
          await panel.getByText("Unread", { exact: true }).waitFor();
          await panel.getByText("Read", { exact: true }).waitFor();
          await page
            .locator("aside")
            .getByRole("button", { name: "Personal details", exact: true })
            .click();
          await page.reload({ waitUntil: "networkidle" });
          assert.equal(await bell.locator("span").count(), 0);
          messages.unshift({
            id: 3,
            title: { en: "New offer", de: "Neues Angebot" },
            message: { en: "A new message", de: "Eine neue Nachricht" },
            details: {
              status: { en: "Shipped", de: "Versandt" },
              items: [
                {
                  name: "Historical name",
                  names: {
                    en: "Ceylon cinnamon",
                    de: "Ceylon-Zimt",
                    fallback: "Historical name",
                  },
                  quantity: 2,
                },
              ],
              offer: { en: "Ten percent off", de: "Zehn Prozent Rabatt" },
            },
            read_at: null,
          });
          await page.evaluate(() => window.dispatchEvent(new Event("focus")));
          await bell.getByText("1", { exact: true }).waitFor();
          await bell.click();
          await panel.getByText("New offer", { exact: true }).waitFor();
          await bell
            .getByText("1", { exact: true })
            .waitFor({ state: "hidden" });
          await panel
            .getByRole("button", { name: "Open message", exact: true })
            .first()
            .click();
          await panel.getByRole("button", { name: "Back to inbox" }).waitFor();
          await panel.getByText("A new message", { exact: true }).waitFor();
          await panel.getByText("Ceylon cinnamon", { exact: true }).waitFor();
          await panel.getByText("Shipped", { exact: true }).waitFor();
          assert.equal(
            await panel.getByText("Ceylon-Zimt", { exact: true }).count(),
            0,
          );
          assert.equal(
            await panel.getByText("Historical name", { exact: true }).count(),
            0,
          );
          assert.equal(
            await panel.getByText("Neues Angebot", { exact: true }).count(),
            0,
          );
          assert.ok(messages.find((m) => m.id === 3).read_at);
          assert.equal(messages.find((m) => m.id === 2).read_at, null);
          await panel.getByRole("button", { name: "Back to inbox" }).click();
          await panel.getByRole("button", { name: /Unread · 1/ }).click();
          await panel
            .getByText("New offer", { exact: true })
            .waitFor({ state: "hidden" });
          await panel.getByText("New delivery", { exact: true }).waitFor();
          await panel.getByRole("button", { name: "Mark all read" }).click();
          await panel
            .getByText("No unread messages", { exact: true })
            .waitFor();
          assert.equal(messages.filter((m) => !m.read_at).length, 0);
          await page.goto(base + "/de/account?tab=notifications", {
            waitUntil: "networkidle",
          });
          await panel.getByText("Neues Angebot", { exact: true }).waitFor();
          assert.equal(
            await panel.getByText("New offer", { exact: true }).count(),
            0,
          );
          await panel
            .getByRole("button", { name: "Nachricht öffnen", exact: true })
            .first()
            .click();
          await panel
            .getByText("Eine neue Nachricht", { exact: true })
            .waitFor();
          await panel.getByText("Ceylon-Zimt", { exact: true }).waitFor();
          await panel.getByText("Versandt", { exact: true }).waitFor();
          assert.equal(
            await panel.getByText("Ceylon cinnamon", { exact: true }).count(),
            0,
          );
          assert.equal(
            await panel.getByText("Ten percent off", { exact: true }).count(),
            0,
          );
          assert.ok(
            await page.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth,
            ),
          );
        } finally {
          await browser.close();
          messages = initialMessages();
          acknowledged = 0;
        }
      },
    );
    await t.test(
      "voucher wallet balances, expiry and fully used vouchers in Chrome",
      async () => {
        walletMode = true;
        const browser = await chromium.launch({
          channel: "chrome",
          headless: true,
        });
        try {
          const base = "http://127.0.0.1:" + port,
            page = await browser.newPage({
              viewport: { width: 375, height: 812 },
            });
          page.setDefaultTimeout(8000);
          await page
            .context()
            .addCookies([
              { name: "ayubo_session", value: "customer", url: base },
            ]);
          await page.goto(base + "/en/account?tab=vouchers", {
            waitUntil: "networkidle",
          });
          const panel = page.locator("#profile-panel");
          await panel.getByText("€20.00", { exact: true }).first().waitFor();
          assert.equal(
            await panel.getByText("€7.00", { exact: true }).count(),
            0,
          );
          assert.equal(
            await panel.getByText("Membership credit", { exact: true }).count(),
            0,
          );
          await panel
            .getByText("Expires 15 Jun 2028", { exact: true })
            .waitFor();
          const active = panel.getByRole("heading", {
              name: /Available vouchers/,
            }),
            used = panel.getByRole("heading", { name: /Fully used vouchers/ });
          await used.waitFor();
          assert.ok(
            (await active.boundingBox()).y < (await used.boundingBox()).y,
          );
          const exhausted = panel
            .locator(".grayscale")
            .filter({ hasText: "USED" });
          assert.equal(await exhausted.count(), 1);
          await exhausted.getByText("Fully used", { exact: true }).waitFor();
          await panel.getByText("Expired", { exact: true }).waitFor();
          await panel
            .getByRole("button", { name: "View voucher", exact: true })
            .first()
            .click();
          await panel.getByText("TEST5678", { exact: true }).waitFor();
          await panel.getByRole("button", { name: "Back to vouchers" }).click();
          await used.waitFor();
          assert.ok(
            await page.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth,
            ),
          );
          await page.goto(base + "/de/account?tab=vouchers", {
            waitUntil: "networkidle",
          });
          await panel
            .getByRole("heading", { name: /Vollständig eingelöste Gutscheine/ })
            .waitFor();
          await panel
            .getByText("Vollständig eingelöst", { exact: true })
            .waitFor();
        } finally {
          await browser.close();
          walletMode = false;
        }
      },
    );
    await t.test(
      "mobile API dashboard, access checks and GET checkout preview",
      async () => {
        assert.equal(
          (await get("/en/admin")).headers.get("location"),
          "/en/account",
        );
        assert.match(
          await (await get("/en/admin", "customer")).text(),
          /no administrative access/,
        );
        assert.ok(!seen.some((path) => path.includes("/admin/")));
        const browser = await chromium.launch({
          channel: "chrome",
          headless: true,
        });
        try {
          const base = "http://127.0.0.1:" + port;
          const page = await browser.newPage();
          page.setDefaultTimeout(7000);
          const session = (value) =>
            page
              .context()
              .addCookies([{ name: "ayubo_session", value, url: base }]);
          await session("admin");
          await page.goto(base + "/en/admin", { waitUntil: "networkidle" });
          await page.getByText("37", { exact: true }).first().waitFor();
          const menu = page.locator("main nav button");
          const labels = [
            "Notifications",
            "Users",
            "Products",
            "Categories",
            "Tax rates",
            "Membership plans",
            "Shipping",
            "Vouchers",
            "Orders",
          ];
          assert.deepEqual(
            await menu.evaluateAll((nodes) =>
              nodes.map((n) => n.getAttribute("aria-label")),
            ),
            labels,
          );
          for (const label of labels) {
            await page
              .locator("main nav")
              .getByRole("button", { name: label, exact: true })
              .click();
            await page.locator("main h3").first().waitFor();
            await page
              .getByRole("button", { name: "Admin Console", exact: true })
              .click();
          }
          assert.ok(
            seen.includes("GET /api/admin/products") &&
              seen.includes("GET /api/admin/orders"),
          );
          assert.ok(!seen.some((p) => p.includes("admin/commerce")));
          await page
            .getByRole("button", { name: "Products", exact: true })
            .click();
          const table = page.locator("main table");
          await table.getByRole("button", { name: /^ID/ }).click();
          assert.equal(
            await table.locator("tbody td").first().innerText(),
            "2",
          );
          await page.locator("input[name=search]").fill("Tea");
          await page
            .locator("select[name=category_id]")
            .selectOption({ label: "Spices" });
          await page.locator("select[name=status]").selectOption("published");
          await Promise.all([
            page.waitForResponse(
              (r) =>
                r.request().method() === "POST" &&
                r.url().endsWith("/en/admin"),
            ),
            page.getByRole("button", { name: "Apply filters" }).click(),
          ]);

          assert.equal(productQuery.get("category_id"), "4");
          assert.equal(productQuery.get("search"), "Tea");
          assert.equal(productQuery.get("status"), "published");
          await Promise.all([
            page.waitForResponse(
              (r) =>
                r.request().method() === "POST" &&
                r.url().endsWith("/en/admin"),
            ),
            page.getByRole("button", { name: "Clear all" }).click(),
          ]);

          assert.ok(
            !productQuery.has("search") &&
              !productQuery.has("category_id") &&
              !productQuery.has("status"),
          );
          await page.setViewportSize({ width: 360, height: 800 });
          assert.ok(
            await page.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth + 1,
            ),
          );
          await page
            .getByRole("button", { name: "Add product", exact: true })
            .click();
          await page.locator("input[name=slug]").waitFor();
          await page
            .getByRole("button", { name: "← Back", exact: true })
            .click();
          const tea = table.getByRole("row").filter({ hasText: "Tea" });
          await tea
            .getByRole("button", { name: "Delete", exact: true })
            .click();
          await page.getByText(/Check the selected record/).waitFor();
          assert.equal(
            await page.locator("main input[name=id]").inputValue(),
            "11",
          );
          page.once("dialog", (dialog) => dialog.dismiss());
          await page.locator("[data-admin-submit]").click();
          assert.ok(!seen.some((path) => path.startsWith("DELETE ")));
          await session("customer");
          await page.goto(base + "/en/checkout", { waitUntil: "networkidle" });
          await page.getByText("Review quote", { exact: true }).click();
          await page.getByText("Calculate total", { exact: true }).click();
          await page.getByText(/Amount due/).waitFor();
          assert.ok(seen.includes("GET /api/checkout/preview"));
          await page.getByLabel("Payment source").selectOption("gift_voucher");
          await page.getByRole("checkbox", { name: /5678/ }).check();
          await page.getByLabel(/Additional codes/).fill("ONE, TWO");
          await page.getByText("Review quote", { exact: true }).click();
          await page.getByText("Calculate total", { exact: true }).click();
          await page.getByText(/Amount due/).waitFor();
          assert.ok(!seen.some((p) => p.startsWith("POST ")));
          await page.goto(base + "/en/account", { waitUntil: "networkidle" });
          assert.equal(
            await page.locator("input[name=birthday]").inputValue(),
            "1990-05-04",
          );
          assert.ok(
            await page.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth + 1,
            ),
          );
          await page.getByText("Clear birthday", { exact: true }).click();
          await page
            .locator("select[name=preferred_language]")
            .selectOption("en");
          await page.getByText("Save changes", { exact: true }).click();
          await page.getByText("Profile updated.", { exact: true }).waitFor();
          assert.equal(profilePatch.birthday, null);
          assert.equal(profilePatch.preferred_language, "en");
          assert.ok(!("email" in profilePatch));
          const visit = (name) =>
            page
              .locator("aside")
              .getByRole("button", { name, exact: true })
              .click();
          await visit("Vouchers");
          await page.getByText("View voucher", { exact: true }).click();
          await page.getByText(/TEST5678/).waitFor();
          await page.locator("#profile-panel svg").first().waitFor();
          await visit("Inbox");
          await page.getByText("Open message").click();
          await page.getByText("Your parcel has shipped").waitFor();
          await visit("Loyalty points");
          await page.getByText("135", { exact: true }).waitFor();
          await visit("Favourites");
          await page.getByText("Ceylon tea", { exact: true }).waitFor();
          await visit("Shipping addresses");
          for (const field of [
            "company",
            "region",
            "address_line2",
            "country_code",
            "is_default",
          ])
            await page.locator("main [name=" + field + "]").waitFor();

          const panel = page.locator("#profile-panel");
          const addressAction = (name) =>
            panel.getByRole("button", { name, exact: true }).click();
          for (const [name, value] of Object.entries({
            recipient: "Anna Meyer",
            street: "Testweg 1",
            city: "Berlin",
            postal_code: "10115",
          }))
            await panel.locator('[name="' + name + '"]').fill(value);
          await addressAction("Save address");
          await panel.getByText("Default", { exact: true }).waitFor();
          await panel.getByText(/Testweg 1/).waitFor();
          await addressAction("Add address");
          await addressAction("Cancel");
          await page.setViewportSize({ width: 375, height: 812 });
          await addressAction("Edit address");
          assert.ok(
            await page.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth,
            ),
          );
          await panel.locator("[name=street]").fill("Testweg 2");
          await addressAction("Save address");
          await panel.getByText(/Testweg 2/).waitFor();
          assert.ok(seen.includes("PATCH /api/addresses/1"));
          await addressAction("Edit address");
          page.once("dialog", (d) => d.accept());
          await addressAction("Delete address");
          await panel.getByText("Shipping address deleted.").waitFor();
          assert.equal(shippingAddress, null);
          await page.setViewportSize({ width: 1280, height: 720 });
          await page.locator("aside").getByText("Delete account").click();
          await page
            .locator("input[name=current_password]")
            .fill("test-password");
          page.once("dialog", (dialog) => dialog.dismiss());
          await panel
            .getByRole("button", { name: "Delete account", exact: true })
            .click();
          assert.ok(!seen.includes("DELETE /api/profile"));
          await page.goto(base + "/de/account", { waitUntil: "networkidle" });
          await page.getByLabel("Bevorzugte Sprache").waitFor();
          await page.setViewportSize({ width: 375, height: 812 });
          await page.getByRole("link", { name: "Kontomenü" }).click();
          await visit("Persönliche Daten");
          assert.ok(
            await page.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth,
            ),
          );
        } finally {
          await browser.close();
        }
      },
    );
    return;
  }
  await t.test("localized routes", async () => {
    assert.equal((await get("/")).headers.get("location"), "/de");
    assert.match(await (await get("/de")).text(), /Ein Stück/);
    assert.match(await (await get("/en")).text(), /A taste of/);
    assert.equal((await get("/fr")).status, 404);
  });
  await t.test(
    "Family plans, member status and account shortcuts",
    async () => {
      const family = async (token) =>
        (await get("/en/membership", token)).text();
      const guest = await family();
      assert.match(guest, /Sign in to join/);
      assert.match(guest, /tab=membership(?:&amp;|&)plan=31/);
      assert.match(guest, /account\?tab=vouchers/);
      assert.match(guest, /account\?tab=loyalty/);
      assert.doesNotMatch(guest, /TEST-0042/);
      const active = await family("active");
      assert.match(active, /TEST-0042/);
      assert.match(active, /Current plan/);
      assert.match(active, /€7\.00/);
      assert.match(active, /Open wallet/);
      for (const status of ["active", "paused", "cancelled", "unknown"])
        assert.doesNotMatch(await family(status), /Join plan/);
      assert.match(await family("inactive"), /Renew membership/);
      assert.match(await family("expired"), /Join plan/);
      assert.match(await family("customer"), /Join plan/);
      const voucherWallet = await (
        await get("/en/account?tab=vouchers", "customer")
      ).text();
      assert.doesNotMatch(voucherWallet, /Membership credit/);
      assert.match(voucherWallet, /No available vouchers/);
      assert.match(
        await (await get("/de/account?tab=loyalty", "customer")).text(),
        /135/,
      );
      assert.match(
        await (await get("/en/account?tab=loyalty")).text(),
        /Sign in to see your loyalty points/,
      );
    },
  );
  await t.test(
    "gift voucher amounts, wallet shortcuts and claiming",
    async () => {
      const gifts = await (await get("/en/gifts")).text();
      assert.match(gifts, /href="#vouchers"/);
      assert.match(gifts, /account\?tab=vouchers#profile-panel/);
      assert.match(gifts, /Claim a code/);
      assert.match(gifts, /Select voucher · €15\.00/);
      assert.match(gifts, /href="#how-it-works"/);
      const german = await (await get("/de/gifts", "customer")).text();
      assert.match(german, /Code einlösen/);
      assert.match(german, /Gutschein auswählen · 15,00\s*€/);
      assert.match(german, /\/de\/account\?tab=vouchers/);
    },
  );
  await t.test("catalogue and malformed response", async () => {
    assert.match(await (await get("/de/shop")).text(), /Fixture-de/);
    assert.match(
      await (await get("/en/shop?page=2")).text(),
      /unavailable right now/,
    );
  });
  await t.test("session and access checks", async () => {
    assert.equal((await get("/receipt/9?admin=1", "customer")).status, 403);
    for (const lang of ["en", "de"]) {
      const receipt = await get("/receipt/9?admin=1&lang=" + lang, "admin");
      assert.equal(receipt.status, 200);
      assert.equal(await receipt.text(), "%PDF-" + lang);
    }
    assert.match(await (await get("/en/account", "expired")).text(), /Sign in/);
    assert.equal(
      (await get("/en/admin")).headers.get("location"),
      "/en/account",
    );
    assert.match(
      await (await get("/en/admin", "customer")).text(),
      /no administrative access/,
    );
    assert.match(
      await (await get("/de/admin", "admin")).text(),
      /admin@example.test/,
    );
  });
  await t.test(
    "catalogue queries, category children and product detail",
    async () => {
      assert.match(await (await get("/en/categories")).text(), /Herbs/);
      await (
        await get(
          "/en/shop?search=salt&category_id=13&sort=price_desc&offers=1&private=no",
        )
      ).text();
      assert.deepEqual(Object.fromEntries(queries.at(-1)), {
        search: "salt",
        category_id: "13",
        sort: "price_desc",
        offers: "1",
        lang: "en",
        per_page: "12",
      });
      const html = await (await get("/en/shop/20")).text();
      assert.match(html, /Test description/);
      assert.match(html, /Related product/);
      assert.equal((await get("/en/shop/99")).status, 404);
      for (const path of ["membership", "gifts"])
        assert.match(await (await get("/en/" + path)).text(), /Test option/);
      assert.match(
        await (await get("/en/cart")).text(),
        /Your cart is empty\./,
      );
      assert.match(
        await (await get("/en/cart", "customer")).text(),
        /Your cart is empty\./,
      );
    },
  );
  await t.test(
    "gift voucher dialogs in Chrome",
    { skip: !process.env.BROWSER_TEST },
    async () => {
      const browser = await chromium.launch({
        channel: "chrome",
        headless: true,
      });
      try {
        const base = "http://127.0.0.1:" + port;
        const page = await browser.newPage({
          viewport: { width: 390, height: 844 },
        });
        page.setDefaultTimeout(8000);
        const dialog = page.getByRole("dialog");
        const press = (name) =>
          dialog.getByRole("button", { name, exact: true }).click();
        await page.goto(base + "/en/gifts", { waitUntil: "networkidle" });
        await page.getByRole("button", { name: /Claim a code/ }).click();
        await dialog
          .getByRole("button", { name: "Sign in", exact: true })
          .waitFor();
        await page.keyboard.press("Escape");
        await dialog.waitFor({ state: "hidden" });
        await page.context().addCookies([
          {
            name: "ayubo_session",
            value: "customer",
            url: base,
            httpOnly: true,
          },
        ]);
        await page.reload({ waitUntil: "networkidle" });
        await page.getByRole("button", { name: /Claim a code/ }).click();
        const code = dialog.getByLabel("Voucher code");
        await code.fill("invalid");
        await press("Claim voucher");
        await dialog.getByText("Invalid voucher code").waitFor();
        await code.fill(" TEST-CODE ");
        await press("Claim voucher");
        await dialog.getByText(/Voucher balance · €13\.75/).waitFor();
        assert.match(
          await dialog
            .getByRole("link", { name: "Open my wallet" })
            .getAttribute("href"),
          /tab=vouchers/,
        );
        await press("Close");
        await page.getByRole("button", { name: /Select voucher/ }).click();
        assert.ok(
          await dialog
            .getByRole("button", { name: "Decrease quantity" })
            .isDisabled(),
        );
        await press("Increase quantity");
        await dialog.getByText("€30.00").waitFor();
        await press("Add to cart");
        await page.waitForURL("**/en/cart");
        assert.deepEqual(added, { variant_id: 31, quantity: 2 });
      } finally {
        added = null;
        await browser.close();
      }
    },
  );
  await t.test(
    "storefront in Chrome",
    { skip: !process.env.BROWSER_TEST },
    async () => {
      const browser = await chromium.launch({
        channel: "chrome",
        headless: true,
      });
      try {
        const base = "http://127.0.0.1:" + port;
        const page = await browser.newPage({
          viewport: { width: 390, height: 844 },
        });
        page.setDefaultTimeout(8000);
        const errors = [];
        page.on("pageerror", (e) => errors.push(e.message));
        await page.goto(base + "/en/account", { waitUntil: "networkidle" });
        const main = page.locator("main");
        const fill = async (fields) => {
          for (const [name, value] of Object.entries(fields))
            await main.locator('[name="' + name + '"]').fill(value);
        };
        const press = (name) =>
          main.getByRole("button", { name, exact: true }).click();
        const user = { email: "test@example.test", password: "TestOnly01234" };
        await fill(user);
        await press("Password show");
        assert.equal(
          await main.locator("[name=password]").getAttribute("type"),
          "text",
        );
        await press("Sign in");
        await main.getByRole("alert").waitFor();
        await main.getByText("Forgot password?").click();
        await main.getByRole("heading", { name: "Forgot password?" }).waitFor();
        await fill({ email: user.email });
        await press("Send reset code");
        await fill({
          code: "000000",
          password: user.password,
          password_confirmation: "wrong",
        });
        await press("Set a new password");
        await main.getByText(/don’t match/).waitFor();
        await fill({ password_confirmation: user.password });
        await press("Set a new password");
        await main.getByText(/invalid or expired/).waitFor();
        await fill({ code: "012345" });
        await press("Set a new password");
        await main.getByText(/Password updated/).waitFor();
        await page.goto(base + "/en/register", { waitUntil: "networkidle" });
        assert.equal(await main.locator('a[href*="step=verify"]').count(), 0);
        const language = main.locator("[name=preferred_language]");
        assert.equal(await language.inputValue(), "en");
        await language.selectOption("de");
        await main.locator("[value=b2b]").check();
        await fill({
          ...user,
          first_name: "Test",
          last_name: "Customer",
          mobile_number: "+491511234567",
          company_name: "Sample",
          birthday: "1995-04-22",
          password_confirmation: user.password,
        });
        await press("Create account");
        await fill({ code: "000000" });
        assert.equal(registration.account_type, "b2b");
        assert.equal(registration.preferred_language, "de");
        assert.equal(registration.birthday, "1995-04-22");
        assert.ok(
          await main.locator("[name=email]").evaluate((el) => el.readOnly),
        );
        await press("Verify email");
        await main.getByText(/invalid or expired/).waitFor();
        await fill({ code: "012345" });
        await press("Verify email");
        await main.getByText(/email is verified/).waitFor();
        await page.goto(base + "/de/register", { waitUntil: "networkidle" });
        assert.equal(await language.inputValue(), "de");
        await language.selectOption("en");
        await fill({
          ...user,
          first_name: "Test",
          last_name: "Customer",
          mobile_number: "+491511234567",
          password_confirmation: user.password,
        });
        await press("Konto erstellen");
        await main.locator("[name=code]").waitFor();
        assert.equal(registration.account_type, "b2c");
        assert.equal(registration.preferred_language, "en");
        assert.equal(registration.birthday, null);
        await page.goto(base + "/en", { waitUntil: "networkidle" });
        const fit = async () =>
          assert.ok(
            await page.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth,
            ),
          );
        await fit();
        await page.getByRole("button", { name: "Next", exact: true }).click();
        await page.getByText("Spices · Sri Lanka").waitFor();
        await page
          .getByRole("button", { name: "Previous", exact: true })
          .click();
        await page.getByRole("button", { name: "Search products" }).click();
        await page.getByRole("searchbox").fill("spice");
        await page.getByRole("searchbox").press("Enter");
        await page.waitForURL("**/en/shop?search=spice");
        await page
          .getByRole("button", { name: "Auf Deutsch wechseln" })
          .click();
        await page.waitForURL("**/de/shop?search=spice");
        await page.getByRole("button", { name: "Switch to English" }).click();
        await page.waitForURL("**/en/shop?search=spice");
        await page.getByRole("button", { name: "Menu", exact: true }).click();
        const nav = page.locator("header nav:visible a");
        assert.deepEqual(await nav.allTextContents(), [
          "Home",
          "Shop",
          "Ayubo Family",
          "Gift Vouchers",
          "Cooking Courses",
          "Contact Us",
        ]);
        await nav.nth(2).click();
        await page
          .getByRole("heading", { name: "Memberships", exact: true })
          .waitFor();
        await page.locator('footer a[href="/en/categories"]').click();
        await page.getByText("Herbs", { exact: true }).click();
        await page.waitForURL("**/shop?category_id=13");
        await fit();
        await page.getByRole("searchbox").fill("salt");
        await page.getByRole("button", { name: "Apply" }).click();
        await page.waitForURL("**/shop?search=salt**");
        await page.locator('main a[href="/en/shop/20"]').click();
        await page.getByText("Test description").waitFor();
        await fit();
        await page.getByRole("button", { name: "C", exact: true }).click();
        await page.getByText("Out of stock", { exact: true }).waitFor();
        await page.getByRole("button", { name: "100 g" }).click();
        await page.getByRole("button", { name: "Add to cart" }).click();
        await page.waitForURL("**/en/cart");
        await page.getByText("Continue to checkout").waitFor();
        assert.equal(added, null);
        await page.getByRole("button", { name: "Remove", exact: true }).click();
        await page.getByText("Your cart is empty.").waitFor();
        await page.goto(base + "/en/shop/20", { waitUntil: "networkidle" });
        await page.getByRole("button", { name: "100 g" }).click();
        await page.context().addCookies([
          {
            name: "ayubo_session",
            value: "customer",
            url: base,
            httpOnly: true,
          },
        ]);
        await page.setViewportSize({ width: 1366, height: 860 });
        await page.getByRole("spinbutton").fill("2");
        await page.getByRole("button", { name: "Add to cart" }).click();
        await page.waitForURL("**/en/cart");
        await page.getByText(/Cart item/).waitFor();
        assert.deepEqual(added, { variant_id: 32, quantity: 2 });
        await page.goto(base + "/en/trade", { waitUntil: "networkidle" });
        await page
          .getByText(/Minimum order/)
          .first()
          .waitFor();
        assert.equal(await page.getByRole("spinbutton").inputValue(), "10");
        await page.getByRole("button", { name: "Add to cart" }).click();
        await page.waitForURL("**/checkout?company=4");
        assert.deepEqual(added, { variant_id: 32, quantity: 10 });
        await page
          .context()
          .addCookies([{ name: "ayubo_session", value: "admin", url: base }]);
        await page.goto(base + "/en/admin", { waitUntil: "networkidle" });
        await page.getByText(/Paid orders · Last 30 days/).waitFor();
        await page.getByText("Tier", { exact: true }).click();
        await page.locator('select[name="id"]').selectOption("4");
        await page.locator('select[name="variant_id"]').selectOption("32");
        await page
          .getByRole("searchbox", { name: "Search sections" })
          .fill("orders");
        await page.getByRole("button", { name: "Orders", exact: true }).click();
        await page.getByRole("button", { name: "View", exact: true }).waitFor();
        await page.getByRole("searchbox", { name: "Search sections" }).fill("");
        page.on("dialog", (dialog) => dialog.accept());
        const op = async (label, operation) => {
          await press(label);
          const button = main.locator(
            'button[data-operation="' + operation + '"]',
          );
          if (!(await button.isVisible()))
            await main.getByText("Use a record ID", { exact: true }).click();
          await button.click();
        };
        const save = async () => {
          const n = writes.length;
          await main.locator("[data-admin-submit]").click();
          await main
            .getByRole("status")
            .getByText("Success", { exact: true })
            .or(main.locator("[role=status]").filter({ hasText: "Success" }))
            .first()
            .waitFor();
          assert.equal(writes.length, n + 1);
          return writes.at(-1).body;
        };
        await press("Products");
        await press("View");
        await press("Edit");
        await main.locator('[name="de_seo_title"]').waitFor();
        await page.waitForFunction(
          () =>
            document.querySelector('[name="de_seo_title"]')?.value ===
            "Grüner Tee",
        );
        await press("Make main");
        await fill({ en_name: "Green tea", de_allergens: "Keine" });
        await press("+ Add variant");
        await fill({
          v1_sku: "LEAF2",
          v1_price_cents: "950",
          v1_ean: "012345678901",
        });
        await main.locator("[name=discount_type]").selectOption("percentage");
        await fill({ discount_value: "10.50" });
        await main
          .getByRole("button", { name: "Preview discount" })
          .first()
          .click();
        await main.getByText(/4\.48/).waitFor();
        const product = await save();
        assert.equal(product.translations.de.seo_title, "Grüner Tee");
        assert.equal(product.translations.en.ingredients, "Leaves");
        assert.equal(product.translations.en.name, "Green tea");
        assert.deepEqual(product.media_ids, [8, 6]);
        assert.equal(product.variants[0].id, 31);
        assert.equal(product.variants[1].price_cents, 950);
        assert.equal(product.discount.discount_type, "percentage");
        await op("Membership plans", "POST admin/membership-plans");
        await press("+ Add bilingual benefit");
        await fill({
          code: "family",
          de_name: "Familie",
          en_name: "Family",
          de_description: "Hallo",
          en_description: "Hello",
          credit_cents: "1000",
          discount_percent: "5",
          tax_rate_id: "1",
          price_cents: "1500",
          perk_en: "Extra",
          perk_de: "Vorteil",
        });
        await press("Move up 3");
        const plan = await save();
        assert.equal(plan.name, "Familie");
        assert.equal(plan.benefits[1].description_de, "Vorteil");
        assert.equal(plan.benefits[0].credit_cents, 1000);
        await op("Notifications", "POST admin/notifications");
        await main.locator("[name=audience]").selectOption("specific");
        await fill({
          title_de: "Neu",
          title_en: "New",
          message_en: "Hello",
          message_de: "Hallo",
          recipients: "6, 7",
        });
        const msg = await save();
        assert.deepEqual(msg.recipients, [6, 7]);
        assert.deepEqual(msg.message, { de: "Hallo", en: "Hello" });
        await main.locator("[name=audience]").selectOption("all");
        let preview = "";
        page.once("dialog", (dialog) => (preview = dialog.message()));
        await press("Review and send");
        await main.getByText("Sent", { exact: true }).waitFor();
        assert.match(preview, /23/);
        assert.match(preview, /Hallo/);
        assert.match(preview, /Hello/);
        assert.equal(writes.at(-1).path, "/api/admin/notifications/8/send");
        await op("Gift voucher amounts", "POST admin/gift-voucher-amounts");
        await fill({
          name_de: "Geschenk",
          name_en: "Gift",
          value_cents: "2000",
        });
        assert.deepEqual(await save(), {
          name_de: "Geschenk",
          name_en: "Gift",
          value_cents: 2000,
        });
        await op("Categories", "POST admin/categories");
        await fill({ slug: "tea", de_name: "Tee", en_name: "Tea" });
        assert.equal((await save()).translations.de.name, "Tee");
        async function openRecord(label) {
          await press(label);
          await press("View");
          await main
            .locator("article div button")
            .filter({ hasText: /^View$/ })
            .last()
            .click();
        }
        await openRecord("Orders");
        await main.getByText(/Refund up to/).click();
        await fill({ amount_cents: "1250", reason: "Test" });
        assert.equal((await save()).amount_cents, 1250);
        await press("← Back");
        await main
          .getByRole("button", { name: "Mark delivered", exact: true })
          .last()
          .click();
        assert.equal((await save()).status, "delivered");
        await openRecord("Users");
        await press("Membership and credit");
        await press("Manage membership");
        await main
          .locator("select[name=status] option[value=paused]")
          .waitFor({ state: "attached" });
        await main.locator("select[name=status]").selectOption("paused");
        assert.equal((await save()).status, "paused");
        await openRecord("Products");
        await press("Manage stock");
        await press("Adjust");
        await fill({ location_id: "3", delta: "-2,5" });
        assert.equal((await save()).delta, "-2.5");
        await press("Shipping methods");
        await press("View");
        await press("Edit rate");
        assert.equal(
          await main.locator("[name=min_gross_cents]").inputValue(),
          "100",
        );
        await fill({ price_cents: "400" });
        assert.equal((await save()).price_cents, 400);
        await openRecord("Vouchers");
        await press("Assign owner");
        await fill({ customer_email: "test@example.test" });
        assert.equal((await save()).customer_email, "test@example.test");
        const command = async (section, route, fields = {}, choices = {}) => {
          await op(section, route);
          await fill(fields);
          for (const [key, v] of Object.entries(choices))
            await main.locator('[name="' + key + '"]').selectOption(v);
          const payload = await save();
          assert.equal(
            writes.at(-1).path,
            "/api/" + route.split(" ")[1].replace("{id}", String(fields.id)),
          );
          return payload;
        };
        assert.equal(
          (
            await command("Tax rates", "POST admin/tax-rates", {
              code: "test",
              country_code: "DE",
              rate_percent: "7,5",
              valid_from: "2027-01-01",
            })
          ).rate_percent,
          "7.5",
        );
        await op("Tax rates", "PATCH admin/tax-rates/{id}");
        await fill({ id: "4" });
        await main.locator('[name="clear_valid_to"]').check();
        assert.equal((await save()).valid_to, null);
        await command("Stock locations", "POST admin/stock-locations", {
          name: "Test",
          code: "test",
        });
        await command("Variants", "POST admin/variants/{id}/stock/receive", {
          id: "7",
          quantity: "2.5",
          location_id: "1",
        });
        await command("Variants", "POST admin/variants/{id}/stock/count", {
          id: "7",
          on_hand: "12",
          location_id: "1",
        });
        await command(
          "Shipping methods",
          "POST admin/shipping-methods",
          { name: "Parcel", code: "test" },
          { active: "true" },
        );
        await command(
          "Shipping methods",
          "POST admin/shipping-methods/{id}/rates",
          {
            id: "3",
            country_code: "DE",
            min_gross_cents: "0",
            tax_rate_id: "1",
            price_cents: "400",
          },
        );
        await command("Shipping rates", "DELETE admin/shipping-rates/{id}", {
          id: "7",
        });
        await command("Orders", "POST admin/orders/{id}/notes", {
          id: "9",
          note: "Internal",
        });
        await command("Orders", "POST admin/orders/{id}/shipments", {
          id: "9",
          carrier: "Post",
          tracking_number: "ABC",
        });
        await command(
          "Orders",
          "POST admin/orders/{id}/status",
          { id: "9" },
          { status: "delivered" },
        );
        await command("Orders", "POST admin/orders/{id}/mark-paid", {
          id: "10",
          reference: "Test",
        });
        await command("Orders", "POST admin/orders/{id}/cancel", {
          id: "11",
          reason: "Test",
        });
        await command("Orders", "POST admin/orders/{id}/resend-vouchers", {
          id: "9",
        });
        const full = await command(
          "Orders",
          "POST admin/orders/{id}/refund",
          { id: "9" },
          { full: "true", restock: "true" },
        );
        assert.equal(full.restock, true);
        assert.equal("amount_cents" in full, false);
        await op("Vouchers", "POST admin/vouchers");
        await fill({ owner_email: user.email, quantity: "2" });
        await main.locator("[name=clear_expires_at]").check();
        await main.locator('[placeholder="0.00"]').fill("12,50");
        const issue = await save();
        assert.equal(issue.expires_at, null);
        assert.equal(issue.value_cents, 1250);
        await command("Vouchers", "PATCH admin/vouchers/{id}", {
          id: "4",
          expires_at: "2030-04-20",
        });
        await command("Vouchers", "POST admin/vouchers/{id}/cancel", {
          id: "4",
        });
        await command(
          "Gift voucher amounts",
          "PATCH admin/gift-voucher-amounts/{id}",
          { id: "44" },
          { on_sale: "false" },
        );
        await op("Media", "POST admin/media");
        await main.locator("[name=file]").setInputFiles({
          name: "sample.png",
          mimeType: "image/png",
          buffer: Buffer.from("mock"),
        });
        assert.equal((await save()).uploaded, true);
        await command("Products", "DELETE admin/products/{id}", { id: "7" });
        await command("Categories", "DELETE admin/categories/{id}", {
          id: "7",
        });
        await command("Notifications", "DELETE admin/notifications/{id}", {
          id: "7",
        });
        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto(base + "/de/admin", { waitUntil: "networkidle" });
        await fit();
        assert.deepEqual(errors, []);
      } finally {
        await browser.close();
      }
    },
  );
});
