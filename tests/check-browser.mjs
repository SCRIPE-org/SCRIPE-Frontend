import { spawn } from "node:child_process";
import { once } from "node:events";
import { createInterface } from "node:readline";
import { stripVTControlCharacters } from "node:util";
import { chromium } from "@playwright/test";
import {
  APP_ROUTE_MANIFEST,
  isRouteUnavailableInEnv,
} from "../src/core/config/app-route-manifest.ts";
import { mkdirSync, readdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { get } from "node:http";
import { gunzipSync, brotliDecompressSync } from "node:zlib";

const dev = process.argv.includes("--dev");
const host = process.argv.includes("--host");
assert(!(dev && host), "Choose either --host or --dev");
const prefix = host ? "host-" : dev ? "dev-" : "";
const entry = host
  ? ["build-server/host.mjs"]
  : ["node_modules/vite/bin/vite.js", ...(dev ? [] : ["preview"])];
mkdirSync("test-results/migration", { recursive: true });
const server = spawn(process.execPath, entry, {
  env: host
    ? {
        ...process.env,
        PORT: "3187",
        NODE_ENV: "production",
        SCRIPE_PUBLIC_ORIGINS: undefined,
        SCRIPE_TRUSTED_PROXY_SECRET: undefined,
      }
    : { ...process.env, PORT: "3187" },
  stdio: ["ignore", "pipe", "inherit"],
  windowsHide: true,
});
const base = "http://localhost:3187";
const results = { requests: {}, journeys: [], failures: [] };

// Read the original wire bytes so a browser's automatic decompression cannot
// hide a stale compressed file or a mismatched Content-Encoding.
function wire(path, encoding) {
  return new Promise((resolve, reject) => {
    const req = get(base + path, { headers: { "Accept-Encoding": encoding } }, (response) => {
      const chunks = [];
      response.on("data", (chunk) => chunks.push(chunk));
      response.on("error", reject);
      response.on("end", () =>
        resolve({
          bytes: Buffer.concat(chunks),
          headers: response.headers,
          status: response.statusCode,
        }),
      );
    });
    req.setTimeout(30000, () => req.destroy(Error("Asset timed out")));
    req.on("error", reject);
  });
}

async function compareEncodings(path) {
  const plain = await wire(path, "br;q=0, gzip;q=0");
  assert.equal(plain.status, 200);
  assert.equal(plain.headers["content-encoding"], undefined);
  const lengths = { identity: plain.bytes.length };
  for (const [encoding, decode] of [
    ["br", brotliDecompressSync],
    ["gzip", gunzipSync],
  ]) {
    const encoded = await wire(path, encoding);
    assert.equal(encoded.status, 200);
    assert.equal(encoded.headers["content-encoding"], encoding);
    assert.match(encoded.headers.vary, /Accept-Encoding/i);
    assert(decode(encoded.bytes).equals(plain.bytes), "Decompressed body differs");
    assert(encoded.bytes.length < plain.bytes.length);
    lengths[encoding] = encoded.bytes.length;
  }
  return lengths;
}

async function checkHostHeaders() {
  const assets = {};
  const html = await (await fetch(base + "/login")).text();
  assert.doesNotMatch(html, /__SCRIPE_[A-Z_]+__/);
  const script = html.match(/src="(\/assets\/[^"]+\.js)"/)?.[1];
  const stylesheet = html.match(/href="(\/assets\/[^"]+\.css)"/)?.[1];
  assert(script && stylesheet, "Missing built JS or CSS");
  for (const [path, type] of [
    [script, "text/javascript"],
    [stylesheet, "text/css"],
    ["/fonts/cairo/Cairo-Regular.ttf", "font/ttf"],
    ["/brand/favicon.svg", "image/svg+xml"],
    ["/offline.html", "text/html"],
  ]) {
    const response = await fetch(base + path, { method: "HEAD" });
    assert.equal(response.status, 200, path);
    const headers = response.headers;
    assert.equal(headers.get("content-type")?.split(";")[0], type, path);
    assert.equal(headers.get("x-content-type-options"), "nosniff", path);
    const cache = headers.get("cache-control");
    if (path.startsWith("/assets/")) assert.match(cache, /immutable/);
    else assert.equal(cache, "no-cache", path);
    if (path === "/offline.html")
      assert.match(headers.get("content-security-policy"), /script-src 'self';/);
    else assert.equal(headers.get("cross-origin-resource-policy"), "cross-origin", path);
    if (/^\/(fonts|brand)\//.test(path))
      assert.equal(headers.get("access-control-allow-origin"), "*", path);
    assets[path] = { type, cache };
  }
  results.assets = assets;
  results.compression = {
    entry: await compareEncodings(script),
    css: await compareEncodings(stylesheet),
  };
}

async function verifyDocument(page, response, language) {
  assert.equal(response.status(), 200);
  const headers = response.headers();
  assert.match(headers["cache-control"], /no-store/);
  const csp = headers["content-security-policy"];
  const scripts = csp
    .split(";")
    .map((rule) => rule.trim())
    .find((rule) => rule.startsWith("script-src "));
  assert(scripts && !scripts.includes("'unsafe-inline'"), "Missing strict script policy");
  if (!dev) assert(!scripts.includes("'unsafe-eval'"));
  const nonce = scripts.match(/'nonce-([^']+)'/)?.[1];
  assert(nonce && nonce !== "__SCRIPE_NONCE__", "Missing response nonce");
  assert(
    await page.locator("#scripe-pre-paint").evaluate((el, value) => el.nonce === value, nonce),
    "HTML nonce differs from its response policy",
  );
  const direction = language === "ar" ? "rtl" : "ltr";
  const html = await response.text();
  // Check the server's opening tag independently of hydration and line wrapping.
  const opening = html.match(/<html\b[^>]*>/i)?.[0];
  assert(opening, "Missing HTML opening tag");
  assert.equal(opening.match(/\slang="([^"]*)"/i)?.[1], language);
  assert.equal(opening.match(/\sdir="([^"]*)"/i)?.[1], direction);
  assert.equal(await page.locator("html").getAttribute("lang"), language);
  assert.equal(await page.locator("html").getAttribute("dir"), direction);
  return nonce;
}

let browser;
try {
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Server startup timed out")), 90000);
    server.once("error", (error) => {
      clearTimeout(timer);
      reject(error);
    });
    server.once("exit", () => {
      clearTimeout(timer);
      reject(new Error("Server exited"));
    });
    const marker = host ? "SCRIPE listening on 127.0.0.1:3187" : "Local:";
    const output = createInterface({ input: server.stdout });
    output.on("line", (line) => {
      if (stripVTControlCharacters(line).includes(marker)) {
        clearTimeout(timer);
        resolve();
      }
    });
  });
  for (const route of APP_ROUTE_MANIFEST) {
    const path = route.pattern.replace(/\[[^\]]+\]/g, "audit-sample");
    const expected = isRouteUnavailableInEnv(route, dev ? "development" : "production")
      ? 404
      : route.binding === "public"
        ? 200
        : 307;
    const response = await fetch(base + path, { redirect: "manual" });
    results.requests[route.pattern] = response.status;
    await response.body?.cancel();
    if (response.status !== expected)
      results.failures.push({ path, expected, actual: response.status });
    assert.equal(response.headers.get("x-frame-options"), "DENY", path);
    assert(
      response.headers.get("content-security-policy")?.includes("frame-ancestors 'none'"),
      path,
    );
  }
  if (host) {
    await checkHostHeaders();
    for (const path of ["/docs", "/commercial/why-scripe-overview?lang=ar"]) {
      const response = await fetch(base + path, { redirect: "manual" });
      assert.equal(response.status, 307);
      assert.equal(
        response.headers.get("location"),
        new URL(path, process.env.VITE_DOCS_URL || "https://docs.scripe.org").href,
      );
    }
  }
  browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH });
  for (const language of ["en", "ar"]) {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      colorScheme: "dark",
    });
    await context.addCookies([{ name: "scr_lang", value: language, url: base }]);
    const page = await context.newPage();
    page.on("pageerror", (error) => results.failures.push(error.message.slice(0, 200)));
    page.setDefaultTimeout(dev ? 180000 : 60000);
    const protectedPath = "/customer-accounts?filter=001&filter=002";
    const first = await page.goto(base + protectedPath);
    await page.locator("input:visible").first().waitFor();
    assert.equal(new URL(page.url()).searchParams.get("redirect"), protectedPath);
    const firstNonce = await verifyDocument(page, first, language);
    const forgot = page.locator('a[href*="/forgot-password"]').first();
    const label = (await forgot.innerText()).trim();
    assert.match(label, language === "ar" ? /نسيت/ : /forgot/i);
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      true,
    );
    await page.evaluate(() => document.fonts.ready);
    const retryNotice = page.getByTestId("sso-discovery-error");
    results[language] = {
      providerRetryVisible: await retryNotice.waitFor({ timeout: 10000 }).then(
        () => true,
        () => false,
      ),
    };
    await page.screenshot({
      path: "test-results/migration/" + prefix + "mobile-" + language + ".png",
      animations: "disabled",
    });
    await forgot.click();
    await page.waitForURL("**/forgot-password*");
    await page.locator("input:visible").first().waitFor();
    await page.goBack();
    await page.locator('a[href*="/forgot-password"]').first().waitFor();
    assert.equal(new URL(page.url()).pathname, "/login");
    const reloaded = await page.reload();
    await page.locator("input:visible").first().waitFor();
    const nextNonce = await verifyDocument(page, reloaded, language);
    assert(firstNonce !== nextNonce, "CSP nonce was reused on reload");
    assert.equal((await forgot.innerText()).trim(), label);
    Object.assign(results[language], { label, firstPaintLocale: true, nonceRotation: true });
    // Exercise DI in the compiled bundle. Intercept before any credentials reach a server.
    const login = /\/api\/v1\/auth\/user\/login(?:\?|$)/;
    await page.route(login, (route) => route.fulfill({ status: 401, json: {} }));
    await page
      .locator('input[type="text"]:visible, input[type="email"]:visible')
      .first()
      .fill("browser-check@example.invalid");
    await page.locator('input[type="password"]:visible').fill("Only-A-Browser-Check-1!");
    await Promise.all([
      page.waitForRequest((request) => request.method() === "POST" && login.test(request.url()), {
        timeout: 10000,
      }),
      page.locator('button[type="submit"]:visible').click(),
    ]);
    if (host) {
      // Evaluate the real production chunk after testing the public entry alone.
      // This catches initialization cycles that only occur after code splitting.
      const bootstrap = readdirSync("dist/assets").find((file) =>
        /^workspace-bootstrap-[\w-]+\.js$/.test(file),
      );
      assert(bootstrap, "Missing workspace bootstrap chunk");
      await page.evaluate(async (url) => {
        await import(url);
      }, "/assets/" + bootstrap);
    }
    results.journeys.push(language);
    await context.close();
  }
  assert.deepEqual(results.failures, []);
} catch (error) {
  results.failures.push(String(error));
  throw error;
} finally {
  try {
    console.log(Object.keys(results.requests).length, results.journeys, results.failures);
    writeFileSync(
      "test-results/migration/" + prefix + "browser.json",
      JSON.stringify(results, null, 2) + "\n",
    );
  } finally {
    try {
      await browser?.close();
    } finally {
      if (server.pid && server.exitCode === null && server.signalCode === null) {
        const stopped = once(server, "exit");
        if (server.kill()) await stopped;
      }
    }
  }
}
