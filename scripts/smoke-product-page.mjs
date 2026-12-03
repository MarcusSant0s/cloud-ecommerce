// Post-deploy smoke test for the product page (run by the `smoke` job in
// .github/workflows/ci.yml, against the live site).
//
// A plain status check is not enough: the product page returns 200 even when
// it breaks later in JavaScript. So this:
//   1. takes a real product from the public API;
//   2. checks the server HTML (what a crawler sees) has its name and JSON-LD;
//   3. opens the page in headless Chromium and checks the name is still on
//      screen after hydration, with no uncaught JavaScript error.
// CSP Report-Only violations are printed as warnings and do not fail the run.
//
// Usage: SITE_URL=https://brendanunes.online node scripts/smoke-product-page.mjs
// Needs the `playwright` package and a Chromium (npx playwright install chromium).

import { chromium } from "playwright";

const SITE_URL = (process.env.SITE_URL || "").replace(/\/$/, "");
if (!SITE_URL) {
  console.error("::error::SITE_URL is not set");
  process.exit(1);
}

function fail(message) {
  console.error(`::error::${message}`);
  process.exit(1);
}

// React escapes these five characters in text content.
const escapeHtml = (s) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;");

// 1. A real product from the catalog.
const listRes = await fetch(`${SITE_URL}/api/product?page=0&size=1`);
if (!listRes.ok) fail(`GET /api/product returned ${listRes.status}`);
const product = (await listRes.json())?.content?.[0];
if (!product) fail("The catalog is empty: there is no product page to test");
const { id, name } = product;
const url = `${SITE_URL}/pecas/${id}`;
console.log(`Testing ${url} ("${name}")`);

// 2. Server HTML, before any JavaScript runs.
const htmlRes = await fetch(url);
if (htmlRes.status !== 200) fail(`${url} returned ${htmlRes.status}`);
const html = await htmlRes.text();
if (!html.includes(escapeHtml(name))) {
  fail(`The server HTML of ${url} does not contain the product name`);
}
if (!html.includes('"@type":"Product"')) {
  fail(`The server HTML of ${url} has no Product JSON-LD`);
}
console.log("Server HTML has the product name and JSON-LD");

// 3. The page in a real browser, after hydration.
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const pageErrors = [];
  const cspReports = [];

  page.on("pageerror", (err) => pageErrors.push(err.message));
  page.on("console", (msg) => {
    if (msg.text().includes("[Report Only]")) cspReports.push(msg.text());
  });

  const response = await page.goto(url, { waitUntil: "networkidle", timeout: 30_000 });
  if (response?.status() !== 200) fail(`The browser got ${response?.status()} for ${url}`);

  // If hydration crashed, the error boundary replaces the page and the
  // heading is gone, so this is checked after the network settles.
  const heading = page.locator("h1", { hasText: name });
  try {
    await heading.first().waitFor({ state: "visible", timeout: 15_000 });
  } catch {
    fail(`The product name is not on screen at ${url} after JavaScript ran`);
  }

  for (const report of cspReports) console.log(`::warning::CSP ${report}`);

  if (pageErrors.length) {
    for (const message of pageErrors) console.error(`Uncaught: ${message}`);
    fail(`${pageErrors.length} uncaught JavaScript error(s) on ${url}`);
  }

  console.log(`Product page OK (${cspReports.length} CSP report-only violation(s))`);
} finally {
  await browser.close();
}
