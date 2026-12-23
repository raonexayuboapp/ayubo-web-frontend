import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const base = "http://127.0.0.1:34104";
const fixture = "http://127.0.0.1:38104/api/";
assert.equal(process.env.AYUBO_DISPOSABLE_TEST, "yes");
const initial = await (await fetch(fixture + "products/2?lang=en")).json();
assert.equal(initial.data.product.name, "Practice tea");
const browser = await chromium.launch({ channel: "chrome", headless: true });
const problems = [];
const button = (page, name) => page.getByRole("button", { name, exact: true });
const visit = (page, path) =>
  page.goto(base + "/en/" + path, { waitUntil: "networkidle" });
async function account(role, width) {
  const page = await browser.newPage({ viewport: { width, height: 840 } });
  page.on("dialog", (d) => d.accept());
  page.on("pageerror", (e) => problems.push(e.message.slice(0, 120)));
  page.setDefaultTimeout(6000);
  await visit(page, "account");
  await page.locator('[name="email"]').fill(role + "@example.test");
  await page
    .locator('[name="password"]')
    .fill(process.env["QA_" + role.toUpperCase()]);
  await button(page, "Sign in").click();
  await button(page, "Sign out").waitFor();
  console.log(role, "signed in");
  return page;
}
const checkWidth = async (p, where) => {
  const extra = await p.evaluate(
    () => document.documentElement.scrollWidth - innerWidth,
  );
  if (extra > 1) problems.push([where, "overflow", extra]);
};
try {
  const c = await account("customer", 375);
  await visit(c, "admin");
  await c.getByText(/no administrative access/).waitFor();
  await visit(c, "account");
  for (const name of [
    "Orders",
    "Bookings",
    "Addresses",
    "Membership",
    "Vouchers",
    "Points",
    "Inbox",
    "Favourites",
    "Profile",
  ]) {
    const b = button(c, name);
    await b.click();
    await c.waitForFunction(
      () =>
        document.querySelector("main button[aria-pressed=true]") ||
        document.querySelector("main [role=alert]"),
    );
    if (await c.locator("main [role=alert]").count())
      problems.push([name, "load failed"]);
    await checkWidth(c, name);
  }
  console.log("customer tabs checked");
  await visit(c, "shop/2");
  await button(c, "Add to basket").click();
  await c.waitForURL("**/en/cart");
  await c.getByText("Edit", { exact: true }).first().click();
  await c.locator('[name="quantity"]').first().fill("3");
  await button(c, "Save").first().click();
  await c.locator("main [role=status]").first().waitFor();
  const feedback = await c.locator("main [role=status]").first().innerText();
  console.log("basket edit", feedback);
  if (feedback !== "Success") problems.push("basket quantity");
  await checkWidth(c, "basket");
  const a = await account("admin", 1366);
  await visit(a, "admin");
  const sections = await a.locator("main nav button").allTextContents();
  console.log("admin sections", sections);
  for (const s of sections.slice(1)) {
    await button(a, s).click();
    const select = a.locator("main form select").first();
    const ops = await select
      .locator("option")
      .evaluateAll((options) => options.map((o) => o.value));
    for (const op of ops.filter(
      (o) =>
        o.startsWith("GET") && !o.includes("{id}") && !o.endsWith("/customers"),
    )) {
      await select.selectOption(op);
      await button(a, "View").click();
      const status = a.locator("main [role=status], main [role=alert]").first();
      await status.waitFor();
      const msg = await status.innerText();
      console.log(op, msg);
      if (msg !== "Success") problems.push([op, msg]);
      await checkWidth(a, op);
    }
  }
  await a.setViewportSize({ width: 360, height: 740 });
  await visit(a, "admin");
  await checkWidth(a, "admin mobile");
  await button(a, "Products").click();
  await button(a, "View").click();
  await a.locator("main [role=status]").waitFor();
  await checkWidth(a, "products mobile");
  console.log("problems", problems);
  assert.equal(problems.length, 0);
} finally {
  await browser.close();
}
