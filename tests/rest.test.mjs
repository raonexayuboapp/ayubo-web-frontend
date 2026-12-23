import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "playwright-core";

// Read-only smoke test. Give the runner test tokens through its environment only.
test("Next production server against standalone REST API", async (t) => {
  const { AYUBO_API_URL, QA_CUSTOMER_TOKEN, QA_ADMIN_TOKEN } = process.env;
  assert.ok(AYUBO_API_URL?.startsWith("http://127.0.0.1:"));
  const api = async (route) => {
    const res = await fetch(AYUBO_API_URL + route);
    assert.equal(res.status, 200);
    return res.json();
  };
  assert.equal((await api("/health")).status, "ok");
  const products = (await api("/products?lang=en")).data.products;
  assert.ok(products.length > 0, "Requires at least one published item");
  const port = 31000 + Math.floor(Math.random() * 1000);
  const base = "http://127.0.0.1:" + port;
  const env = { ...process.env, NEXT_TELEMETRY_DISABLED: "1" };
  delete env.QA_CUSTOMER_TOKEN;
  delete env.QA_ADMIN_TOKEN;
  const app = spawn(
    process.execPath,
    [
      "node_modules/next/dist/bin/next",
      "start",
      "-H",
      "127.0.0.1",
      "-p",
      String(port),
    ],
    { windowsHide: true, stdio: "inherit", env },
  );
  t.after(() => app.kill());
  for (let n = 0; n < 100; n++) {
    if (app.exitCode !== null) throw Error("Server exited");
    if (await fetch(base, { redirect: "manual" }).catch(() => null)) break;
    await delay(200);
  }
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  t.after(() => browser.close());
  const page = await browser.newPage();
  page.setDefaultTimeout(12000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(base + "/en/shop");
  await page
    .locator("main")
    .getByText(products[0].name, { exact: true })
    .first()
    .waitFor();
  await page.goto(base + "/en/courses");
  const classes = (await api("/courses?lang=en")).data.sessions;
  if (classes.length)
    await page
      .locator("main")
      .getByText(classes[0].name, { exact: true })
      .first()
      .waitFor();
  const session = async (token) =>
    page
      .context()
      .addCookies([
        { name: "ayubo_session", value: token, url: base, httpOnly: true },
      ]);
  if (QA_CUSTOMER_TOKEN) {
    await session(QA_CUSTOMER_TOKEN);
    await page.goto(base + "/en/account", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Orders", exact: true }).click();
    await page
      .locator("main")
      .getByText(/No orders yet|AYO-/)
      .first()
      .waitFor();
    await page.goto(base + "/en/trade");
    await page.getByText("Apply for a wholesale account").waitFor();
    if (process.env.QA_RETAIL_CART) {
      await page.goto(base + "/en/checkout", { waitUntil: "networkidle" });
      await page.getByRole("button", { name: "Review quote" }).click();
      await page.getByRole("button", { name: "Calculate total" }).click();
      await page.getByRole("button", { name: "Place order" }).waitFor();
    }
    await page.goto(base + "/en/admin");
    await page.getByText(/no administrative access/).waitFor();
  }
  if (QA_ADMIN_TOKEN) {
    await session(QA_ADMIN_TOKEN);
    await page.goto(base + "/en/admin", { waitUntil: "networkidle" });
    await page.getByText("Wholesale accounts").waitFor();
    await page.getByRole("button", { name: "Products", exact: true }).click();
    await page.getByRole("button", { name: "View", exact: true }).click();
    await page.getByText("Success", { exact: true }).waitFor();
  }
  assert.deepEqual(errors, []);
});
