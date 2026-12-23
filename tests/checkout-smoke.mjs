import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const base = "http://127.0.0.1:34104/en/";
assert.equal(process.env.AYUBO_DISPOSABLE_TEST, "yes");
const chrome = await chromium.launch({ channel: "chrome", headless: true });
const uid = Date.now(),
  errors = [];
const go = (page, path) => page.goto(base + path, { waitUntil: "networkidle" });
const btn = (scope, name) => scope.getByRole("button", { name, exact: true });
async function fill(scope, data) {
  for (const [key, value] of Object.entries(data)) {
    const f = scope.locator('[name="' + key + '"]').first();
    if ((await f.evaluate((el) => el.tagName)) === "SELECT")
      await f.selectOption(String(value));
    else await f.fill(String(value));
  }
}
async function login(role) {
  const page = await chrome.newPage({ viewport: { width: 1280, height: 840 } });
  page.setDefaultTimeout(5500);
  page.on("dialog", (dialog) => dialog.accept());
  page.on("pageerror", (e) => errors.push(e.message.slice(0, 120)));
  await go(page, "account");
  await fill(page, {
    email: role + "@example.test",
    password: process.env["QA_" + role.toUpperCase()],
  });
  await btn(page, "Sign in").click();
  await btn(page, "Sign out").waitFor();
  return page;
}
async function run(name, test) {
  try {
    await test();
    console.log("pass", name);
  } catch (e) {
    console.log("failed", name, e.message.slice(0, 230));
    errors.push(name);
  }
}
async function submit(scope, label) {
  await btn(scope, label).click();
  const msg = scope.locator("[role=status],[role=alert]").first();
  await msg.waitFor();
  assert.equal(await msg.innerText(), "Success");
}
async function place(page) {
  await page.getByRole("checkbox").first().check();
  await btn(page, "Place order").click();
  await page
    .getByText(/AYO-|unpaid/)
    .first()
    .waitFor();
}
try {
  const a = await login("admin"),
    c = await login("customer");
  await go(c, "shop/2");
  assert.ok(
    (await c.locator("main").innerText()).includes("Practice tea"),
    "Requires isolated test services",
  );
  async function operation(section, op, data) {
    await go(a, "admin");
    await btn(a, section).click();
    await a.locator("main form select").first().selectOption(op);
    const form = a.locator("main form").first();
    await fill(form, data);
    await submit(a.locator("main"), "Apply");
  }
  await run("voucher issue", () =>
    operation("Vouchers", "POST admin/vouchers", {
      owner_email: "customer@example.test",
      quantity: 2,
      value_cents: 1500,
    }),
  );
  await run("category creation", () =>
    operation("Categories", "POST admin/categories", {
      slug: "test-" + uid,
      de_name: "Test",
      en_name: "Sample",
    }),
  );
  await run("product draft", () =>
    operation("Products", "POST admin/products", {
      slug: "draft-" + uid,
      de_name: "Test",
      en_name: "Sample",
      tax_rate_id: 1,
      product_type: "physical",
      sku: "SKU" + uid,
      price_cents: 990,
    }),
  );
  await run("receive stock", () =>
    operation("Variants", "POST admin/variants/{id}/stock/receive", {
      id: 2,
      location_id: 1,
      quantity: "2.500",
    }),
  );
  await run("notification draft only", () =>
    operation("Notifications", "POST admin/notifications", {
      audience: "all",
      title_en: "QA",
      message_en: "Example",
      title_de: "Test",
      message_de: "Beispiel",
    }),
  );
  await run("customer address", async () => {
    await go(c, "account");
    await btn(c, "Addresses").click();
    const form = c
      .locator("form")
      .filter({ has: btn(c, "Save address") })
      .last();
    await fill(form, {
      recipient: "Sample User",
      street: "Teststrasse " + uid,
      city: "Berlin",
      postal_code: "10115",
      country_code: "DE",
    });
    await submit(form, "Save address");
  });
  await run("retail order", async () => {
    await go(c, "shop/2");
    await btn(c, "Add to basket").click();
    await c.waitForURL("**/cart");
    await go(c, "checkout");
    await btn(c, "Review quote").click();
    await btn(c, "Calculate total").click();
    await place(c);
    await btn(c, "Pay order").click();
    await c.getByText("paid", { exact: true }).first().waitFor();
    await btn(c, "Pay order").waitFor({ state: "detached" });
  });
  await run("business application and approval", async () => {
    await go(c, "trade");
    await fill(c, { company_name: "Test " + uid });
    await submit(c.locator("main"), "Submit application");
    await go(a, "admin");
    const row = a
      .locator("span")
      .filter({ hasText: "Test " + uid })
      .locator("..");
    await btn(row, "Approved").click();
    await btn(row, "Suspended").waitFor();
    await go(c, "trade");
    await c.getByText("approved", { exact: true }).first().waitFor();
    const quote = c
        .locator("article")
        .filter({ hasText: "Test " + uid })
        .getByText("Quote my basket", { exact: false })
        .last(),
      company = new URL(
        await quote.getAttribute("href"),
        base,
      ).searchParams.get("company");
    await go(a, "admin");
    await a.getByText("Tier", { exact: true }).click();
    const tier = a
      .locator("details")
      .filter({ hasText: "Minimum order quantity" })
      .first();
    await fill(tier, {
      id: company,
      variant_id: 2,
      unit_price_net: "6.00",
      minimum_quantity: 1,
    });
    await submit(tier, "Save");
    await go(c, "shop/2");
    await btn(c, "Add to basket").click();
    await c.waitForURL("**/cart");
    await go(c, "checkout?company=" + company);
    await btn(c, "Review quote").click();
    await c.getByText(/6\.42/).first().waitFor();
    await place(c);
  });
  await run("course booking", async () => {
    await go(a, "admin");
    const session = a
      .locator("details")
      .filter({ hasText: "Course ID" })
      .first();
    await session.locator("summary").click();
    const date = (h) =>
      new Date(uid + 864000000 + h * 3600000).toISOString().slice(0, 16);
    await fill(session, {
      id: 1,
      starts_at: date(0),
      ends_at: date(1),
      capacity: 10,
      venue: "QA " + uid,
    });
    await submit(session, "Save");
    await go(c, "courses");
    await place(
      c
        .locator("article")
        .filter({ hasText: "QA " + uid })
        .first(),
    );
    await go(c, "account");
    await btn(c, "Bookings").click();
    await c.getByText("pending_payment", { exact: true }).first().waitFor();
  });
  await run("logout", async () => {
    await go(c, "account");
    await btn(c, "Sign out").click();
    await btn(c, "Sign in").waitFor();
  });
  console.log("failures", errors);
  assert.equal(errors.length, 0);
} finally {
  await chrome.close();
}
