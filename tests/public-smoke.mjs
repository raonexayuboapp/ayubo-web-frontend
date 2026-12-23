import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const base = process.env.TEST_SITE_URL || "http://127.0.0.1:3000";
const browser = await chromium.launch({ channel: "chrome", headless: true });
const errors = [];
try {
  const page = await browser.newPage();
  page.on("pageerror", (e) => errors.push(e.message.slice(0, 120)));
  page.on("response", (r) => {
    if (r.status() >= 400 && r.url().startsWith(base))
      errors.push([r.status(), new URL(r.url()).pathname]);
  });
  const list = await (
    await fetch(
      (process.env.AYUBO_API_URL || "http://127.0.0.1:8000/api") +
        "/products?lang=en",
    )
  ).json();
  for (const lang of ["en", "de"]) {
    await page.setViewportSize(
      lang === "en"
        ? { width: 1366, height: 860 }
        : { width: 360, height: 780 },
    );
    for (const path of [
      "",
      "/shop",
      "/shop/" + list.data.products[0].id,
      "/categories",
      "/membership",
      "/gifts",
      "/courses",
      "/account",
      "/trade",
      "/cart",
      "/checkout",
      "/register",
      "/register?step=forgot",
      "/register?step=reset",
      "/register?step=verify",
      "/admin",
    ]) {
      const url = "/" + lang + path;
      const r = await page.goto(base + url, { timeout: 90000 });
      await page.waitForSelector("main", { timeout: 12000 });
      const visible = await page.locator("main").innerText();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      );
      const missing =
        visible.includes("unavailable right now") ||
        visible.includes("nicht erreichbar") ||
        visible.includes("Request failed") ||
        visible.includes("Anfrage fehlgeschlagen");
      console.log(
        url,
        r.status(),
        visible.length,
        "overflow",
        overflow,
        missing ? "unavailable" : "",
      );
      if (r.status() !== 200 || !visible || missing || overflow > 1)
        errors.push(url);
      if (path === "/admin") assert.match(page.url(), /account/);
    }
  }
  console.log("Problems", errors.slice(0, 25));
  assert.equal(errors.length, 0);
} finally {
  await browser.close();
}
