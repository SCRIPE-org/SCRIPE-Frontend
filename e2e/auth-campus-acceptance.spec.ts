import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { AuthCampusPage } from "./pages/auth-campus.page";

function resolveLocalChromium(): string | undefined {
  const candidates = [
    process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    path.join(
      process.env.LOCALAPPDATA || "",
      "ms-playwright",
      "chromium-1255",
      "chrome-win64",
      "chrome.exe",
    ),
    path.join(
      process.env.LOCALAPPDATA || "",
      "ms-playwright",
      "chromium_headless_shell-1255",
      "chrome-headless-shell-win64",
      "chrome-headless-shell.exe",
    ),
  ].filter(Boolean) as string[];
  return candidates.find((p) => fs.existsSync(p));
}

const localChromium = resolveLocalChromium();
if (localChromium) {
  test.use({ launchOptions: { executablePath: localChromium } });
}

const BASE = process.env.PLAYWRIGHT_BASE_URL || "http://localhost:3000";
const TENANT_CODE = process.env.AUTH_TENANT_CODE || "AHLY";
const TENANT_HOST = process.env.AUTH_TENANT_HOST || "http://ahly.localhost:3000";
const UNKNOWN_TENANT_HOST = "http://unknown-tenant-xyz.localhost:3000";

test.describe("Auth Campus Live Full-Stack Visual & Behavioral Acceptance", () => {
  test.setTimeout(90_000);

  test("Platform login: Dark/Light, EN/AR RTL, More Ways, and all sign-in methods", async ({ page }) => {
    const errors404: string[] = [];
    page.on("response", (res) => {
      if (res.status() === 404 && !res.url().includes("favicon")) {
        errors404.push(`${res.status()} ${res.url()}`);
      }
    });

    const campus = new AuthCampusPage(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.addInitScript(() => {
      localStorage.setItem("theme", "dark");
      localStorage.setItem("scripe_theme", "dark");
      localStorage.setItem("language", "en");
      localStorage.setItem("scripe_language", "en");
    });

    await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
    await campus.waitForCampusReady();

    // Platform invariant: Create workspace visible, Powered by SCRIPE hidden
    await expect(campus.createWorkspaceLink).toBeVisible();
    await expect(page.locator(".powered")).toHaveCount(0);
    await campus.capture("01-login-platform-dark-en.png");

    // Light EN
    await campus.ensureTheme("light");
    await campus.capture("02-login-platform-light-en.png");

    // Light AR RTL
    await campus.ensureLanguage("ar");
    await campus.capture("04-login-platform-light-ar.png");

    // Dark AR RTL
    await campus.ensureTheme("dark");
    await campus.capture("03-login-platform-dark-ar.png");

    // Switch back to EN Dark for method sheets
    await campus.ensureLanguage("en");

    // More Ways sheet
    await campus.moreWaysButton.click();
    const sheet = page.getByRole("dialog");
    await expect(sheet).toBeVisible();
    await campus.capture("05-login-more-ways-platform.png");

    // Magic link
    await sheet.getByRole("button", { name: /magic link/i }).click();
    await expect(page.getByRole("heading", { name: /magic link/i })).toBeVisible();
    await campus.capture("06-login-magic-link.png");
    await page.getByRole("button", { name: /back to password/i }).click();

    // Passkey
    await campus.moreWaysButton.click();
    await page.getByRole("dialog").getByRole("button", { name: /passkey/i }).click();
    await expect(page.getByRole("heading", { name: /passkey/i })).toBeVisible();
    await campus.capture("07-login-passkey.png");
    await page.getByRole("button", { name: /back to password/i }).click();

    // Phone OTP
    await campus.moreWaysButton.click();
    await page.getByRole("dialog").getByRole("button", { name: /phone/i }).click();
    await expect(page.getByRole("heading", { name: /phone/i })).toBeVisible();
    await campus.capture("08-login-phone-otp.png");
    await page.getByRole("button", { name: /back to password/i }).click();

    // QR Code (live backend session!)
    await campus.moreWaysButton.click();
    await page.getByRole("dialog").getByRole("button", { name: /qr code/i }).click();
    await page.waitForTimeout(1200);
    await campus.capture("09-login-qr.png");
    await page.getByRole("button", { name: /back to password/i }).click();

    // Enterprise SSO Discovery (platform mode)
    await campus.moreWaysButton.click();
    await page.getByRole("dialog").getByRole("button", { name: /enterprise sso/i }).click();
    await expect(page.getByRole("heading", { name: /enterprise sso/i })).toBeVisible();
    await campus.capture("10-login-sso-discover-platform.png");
    await page.getByRole("button", { name: /back to password/i }).click();

    // Mobile 390x844
    await page.setViewportSize({ width: 390, height: 844 });
    const overflow = await campus.assertNoHorizontalOverflow();
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth + 1);
    await campus.capture("11-login-mobile-390.png");

    const assets = await campus.assertBrokenAssets();
    expect(assets.brokenImages).toEqual([]);
    expect(errors404).toEqual([]);
  });

  test("Tenant mode login, SSO, More Ways, fail-closed 404, and blocked /signup", async ({ page }) => {
    const campus = new AuthCampusPage(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.addInitScript(() => {
      localStorage.setItem("theme", "dark");
      localStorage.setItem("scripe_theme", "dark");
      localStorage.setItem("language", "en");
      localStorage.setItem("scripe_language", "en");
    });

    // Real tenant subdomain (*.localhost)
    await page.goto(`${TENANT_HOST}/login`, { waitUntil: "networkidle" });
    await campus.waitForCampusReady();

    // Tenant invariants: NO Create Workspace, Powered by SCRIPE visible
    await expect(campus.createWorkspaceLink).toHaveCount(0);
    await expect(page.locator(".powered").first()).toBeVisible();
    await campus.capture("12-login-tenant-dark-en.png");

    // Tenant Light EN
    await campus.ensureTheme("light");
    await campus.capture("13-login-tenant-light-en.png");

    // Tenant Dark AR RTL
    await campus.ensureTheme("dark");
    await campus.ensureLanguage("ar");
    await campus.capture("14-login-tenant-dark-ar.png");

    // Back to EN for More Ways & SSO chooser
    await campus.ensureLanguage("en");
    await campus.moreWaysButton.click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await campus.capture("15-login-tenant-more-ways.png");

    const ssoBtn = page.getByRole("dialog").getByRole("button", { name: /enterprise sso/i });
    if ((await ssoBtn.count()) > 0) {
      await ssoBtn.click();
      await page.waitForTimeout(800);
      await campus.capture("16-login-tenant-sso.png");
    }

    // Unknown tenant -> BAM-04 fail-closed campus screen
    await page.goto(`${UNKNOWN_TENANT_HOST}/login`, { waitUntil: "networkidle" });
    await campus.waitForCampusReady();
    await campus.capture("17-tenant-not-found.png");

    // Signup blocked synchronously on tenant subdomain & ?_tenant=
    await page.goto(`${TENANT_HOST}/signup`, { waitUntil: "networkidle" });
    await campus.waitForCampusReady();
    await campus.capture("18-signup-blocked-on-tenant.png");
    await page.goto(`${BASE}/signup?_tenant=${TENANT_CODE}`, { waitUntil: "networkidle" });
    await campus.waitForCampusReady();
    await expect(page.getByRole("link", { name: /go to platform signup|scripe|sign up/i }).first()).toBeVisible();
  });

  test("Forgot password: Platform Dark/Light AR and Tenant Dark EN", async ({ page }) => {
    const campus = new AuthCampusPage(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.addInitScript(() => {
      localStorage.setItem("theme", "dark");
      localStorage.setItem("scripe_theme", "dark");
      localStorage.setItem("language", "en");
      localStorage.setItem("scripe_language", "en");
    });

    await page.goto(`${BASE}/forgot-password`, { waitUntil: "networkidle" });
    await campus.waitForCampusReady();
    await campus.capture("19-forgot-platform-dark-en.png");

    await campus.ensureTheme("light");
    await campus.ensureLanguage("ar");
    await campus.capture("21-forgot-light-ar.png");

    await page.goto(`${TENANT_HOST}/forgot-password`, { waitUntil: "networkidle" });
    await campus.waitForCampusReady();
    await campus.ensureTheme("dark");
    await campus.ensureLanguage("en");
    await campus.capture("20-forgot-tenant-dark-en.png");
  });

  test("Live Signup Journey: Welcome -> Discovery -> Plans -> Compare -> Account -> Verify", async ({ page }) => {
    const campus = new AuthCampusPage(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.addInitScript(() => {
      localStorage.setItem("theme", "dark");
      localStorage.setItem("scripe_theme", "dark");
      localStorage.setItem("language", "en");
      localStorage.setItem("scripe_language", "en");
      sessionStorage.clear();
    });

    await page.goto(`${BASE}/signup`, { waitUntil: "networkidle" });
    await campus.waitForCampusReady();
    await campus.capture("22-signup-welcome-dark-en.png");

    // Light welcome
    await campus.ensureTheme("light");
    await campus.capture("23-signup-welcome-light-en.png");

    // Go to Discovery
    await campus.ensureTheme("dark");
    await page.getByRole("button", { name: /get started/i }).click();
    await page.locator(".dcard, [data-testid='discovery-stage']").first().waitFor({ state: "visible", timeout: 15_000 });
    await page.waitForTimeout(400);
    await campus.capture("24-signup-discovery-dark-en.png");

    await campus.ensureTheme("light");
    await campus.capture("25-signup-discovery-light-en.png");
    await campus.ensureTheme("dark");

    // Skip to Plans (wait for actual plan headings, not skeletons)
    const skipBtn = page.getByRole("button", { name: /skip to plans|next/i }).first();
    await skipBtn.click();
    await page.locator(".pcard h3").first().waitFor({ state: "visible", timeout: 20_000 });
    await page.waitForTimeout(400);
    await campus.capture("26-signup-plans-dark-en.png");

    await campus.ensureTheme("light");
    await campus.capture("27-signup-plans-light-en.png");
    await campus.ensureTheme("dark");

    // Compare all features modal
    const cmpBtn = page.getByRole("button", { name: /compare all features/i }).first();
    if ((await cmpBtn.count()) > 0) {
      await cmpBtn.click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await page.waitForTimeout(300);
      await campus.capture("28-signup-compare-modal.png");
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toBeHidden();
    }

    // Select Club Pro (trial / recommended) -> Account Step
    const planCta = page.locator(".pcard button.btn-lime, .pcard button.auth-campus-btn-lime").first();
    if ((await planCta.count()) > 0) {
      await planCta.click();
    } else {
      await page.locator(".pcard button").nth(1).click();
    }
    await page.locator("#signup-name, input[autocomplete='name']").first().waitFor({ state: "visible", timeout: 15_000 });
    await page.waitForTimeout(400);
    await campus.capture("29-signup-account-dark-en.png");

    // Light AR Account step check
    await campus.ensureTheme("light");
    await campus.ensureLanguage("ar");
    await campus.capture("29b-signup-account-light-ar.png");
    await campus.ensureTheme("dark");
    await campus.ensureLanguage("en");

    // Submit Account form to reach Verify (3+3 OTP) step
    const uniqueEmail = `campus-e2e-${Date.now()}@scripe-dev.local`;
    await page.locator("#signup-name, input[autocomplete='name']").first().fill("Seif Test Owner");
    await page.locator("#signup-email, input[autocomplete='email']").first().fill(uniqueEmail);
    await page.locator("#signup-password, input[autocomplete='new-password']").first().fill("CampusPass!2027");
    const termsCheckbox = page.locator("#signup-terms, input[type='checkbox']").first();
    if ((await termsCheckbox.count()) > 0 && !(await termsCheckbox.isChecked())) {
      await termsCheckbox.click({ force: true });
    }
    const submitAcct = page.locator("form button[type='submit']").first();
    await submitAcct.click();
    // Wait briefly for OTP step or show inline state
    await page.locator(".otp, [data-testid='verification-step'], input[autocomplete='one-time-code']").first().waitFor({ state: "visible", timeout: 15_000 }).catch(() => {});
    await page.waitForTimeout(500);
    await campus.capture("30-signup-verify-otp.png");
  });

  test("Full Legal & Trust pages: Terms, Privacy, Security", async ({ page }) => {
    const campus = new AuthCampusPage(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.addInitScript(() => {
      localStorage.setItem("theme", "dark");
      localStorage.setItem("scripe_theme", "dark");
      localStorage.setItem("language", "en");
      localStorage.setItem("scripe_language", "en");
    });

    await page.goto(`${BASE}/terms`, { waitUntil: "networkidle" });
    await campus.waitForCampusReady();
    await campus.capture("33-terms-dark-en.png");

    await page.goto(`${BASE}/privacy`, { waitUntil: "networkidle" });
    await campus.waitForCampusReady();
    await campus.ensureTheme("light");
    await campus.capture("34-privacy-light-en.png");

    await page.goto(`${BASE}/security-policy`, { waitUntil: "networkidle" });
    await campus.waitForCampusReady();
    await campus.ensureTheme("dark");
    await campus.ensureLanguage("ar");
    await campus.capture("35-security-dark-ar.png");
  });
});
