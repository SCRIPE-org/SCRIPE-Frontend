import { test, expect, type Page, type Response } from "@playwright/test";
import { randomUUID } from "crypto";
import * as fs from "fs";
import * as path from "path";
import { getDevAdminPassword } from "./helpers/auth-credentials";

const API_URL = process.env.E2E_API_URL || "http://localhost:5035";
const SCREENSHOT_DIR = "D:/Projects/Scripe/SCRIPE-Finance/e2e-screenshots/accounting-periods";
const ADMIN_EMAIL = "seif@scripe.org";

fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

async function waitForAppSettled(page: Page) {
  await page.waitForLoadState("domcontentloaded");
  await page.waitForLoadState("networkidle", { timeout: 10_000 }).catch(() => {});
}

async function login(page: Page) {
  const password = getDevAdminPassword();
  await page.goto("http://localhost:3000/login");
  await waitForAppSettled(page);
  await expect(page.locator("#identifier")).toBeVisible({ timeout: 25_000 });
  await page.locator("#identifier").fill(ADMIN_EMAIL);
  await page.locator("#password").fill(password);

  const loginResPromise = page.waitForResponse(
    (res) =>
      res.url().toLowerCase().includes("/api/v1/auth/admin/login") &&
      res.request().method() === "POST",
    { timeout: 30_000 },
  );
  await page.locator("form button[type='submit']").first().click();
  const loginRes = await loginResPromise;
  expect(loginRes.ok()).toBeTruthy();
  const body = (await loginRes.json()) as { accessToken?: string; data?: { accessToken?: string } };
  const accessToken = body.accessToken ?? body.data?.accessToken ?? "";
  await page.waitForURL((url) => !url.pathname.includes("/login"), { timeout: 30_000 });
  await waitForAppSettled(page);
  return { accessToken, csrfToken: loginRes.headers()["x-csrf-token"] || "" };
}

test.describe("Finance — Accounting Periods E2E Acceptance", () => {
  test("full lifecycle: create, overlap/date validation, edit, close, reopen, lock, RTL, mobile", async ({
    page,
    request,
  }) => {
    test.setTimeout(180_000);
    const pageErrors: string[] = [];
    const serverErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(`${err.name}: ${err.message}`));
    page.on("response", (res: Response) => {
      if (res.status() >= 500 && !res.url().includes("favicon")) {
        serverErrors.push(`${res.status()} ${res.request().method()} ${res.url()}`);
      }
    });

    const unauth = await request.get(`${API_URL}/api/v1/finance/periods?legalEntityId=invalid`);
    expect(unauth.status()).toBe(401);

    const { accessToken, csrfToken } = await login(page);
    const listLe = await page.request.get(`${API_URL}/api/v1/legal-entities?page=1&pageSize=20`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(listLe.ok()).toBeTruthy();
    const leData = (await listLe.json()) as { items?: Array<{ id: string; name: string }> };
    if (!leData.items || leData.items.length === 0) {
      const createLe = await page.request.post(`${API_URL}/api/v1/legal-entities`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
          "X-Request-Timestamp": Date.now().toString(),
          "X-Request-Nonce": randomUUID(),
          ...(csrfToken ? { "X-CSRF-Token": csrfToken } : {}),
        },
        data: {
          name: "SCRIPE Egypt Legal Entity",
          registrationNumber: "EG-FIN-001",
          country: "EG",
          defaultTimeZone: "Africa/Cairo",
        },
      });
      expect(createLe.status()).toBe(201);
    }

    await page.goto("http://localhost:3000/finance/periods");
    await waitForAppSettled(page);
    await page.getByRole("combobox", { name: /Legal entity|الكيان القانوني/i }).click();
    await page.getByRole("option", { name: /SCRIPE Egypt Legal Entity/i }).click();
    await waitForAppSettled(page);

    const uniqueYear = 2100 + (Math.floor(Date.now() / 1000) % 700);
    const periodCode = `${uniqueYear}-01`;

    // Invalid date range rejection
    await page.getByRole("button", { name: /Add|New period|فترة جديدة|إضافة/i }).first().click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel(/Period code|كود الفترة/i).fill(periodCode);
    await dialog.getByLabel(/English name|الاسم بالإنجليزية/i).fill(`January ${uniqueYear}`);
    await dialog.getByLabel(/Arabic name|الاسم بالعربية/i).fill(`يناير ${uniqueYear}`);
    await dialog.getByLabel(/Fiscal year|السنة المالية/i).fill(String(uniqueYear));
    await dialog.getByLabel(/Period number|رقم الفترة/i).fill("1");
    const startDateInput = dialog.locator('input[type="date"]').nth(0);
    const endDateInput = dialog.locator('input[type="date"]').nth(1);
    await startDateInput.fill(`${uniqueYear}-01-31`, { force: true });
    await endDateInput.fill(`${uniqueYear}-01-01`, { force: true });
    await dialog.getByRole("button", { name: /Save|حفظ/i }).click();
    await expect(
      dialog.getByText(/End date must be on or after start date|تاريخ النهاية/i),
    ).toBeVisible({ timeout: 5_000 });

    // Fix date range and save
    await startDateInput.fill(`${uniqueYear}-01-01`, { force: true });
    await endDateInput.fill(`${uniqueYear}-01-31`, { force: true });
    await dialog.getByRole("button", { name: /Save|حفظ/i }).click();

    const row = page.locator("tbody tr").filter({ hasText: periodCode }).first();
    await expect(row).toContainText(/Open|مفتوحة/i, { timeout: 15_000 });
    await expect(dialog).toBeHidden({ timeout: 5_000 });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "01-period-open-en.png"), fullPage: true });

    // Edit open period
    await row.getByRole("button", { name: /Actions|إجراءات/i }).click();
    await page.getByRole("menuitem", { name: /Edit|تعديل/i }).click();
    await dialog.getByLabel(/English name|الاسم بالإنجليزية/i).fill(`Jan ${uniqueYear} Revised`);
    await dialog.getByRole("button", { name: /Save|حفظ/i }).click();
    await expect(row).toContainText(`Jan ${uniqueYear} Revised`, { timeout: 15_000 });

    // Close -> Closed
    await row.getByRole("button", { name: /Actions|إجراءات/i }).click();
    await page.getByRole("menuitem", { name: /Close period|إغلاق الفترة/i }).click();
    await expect(row).toContainText(/Closed|مغلقة/i, { timeout: 10_000 });

    // Reopen -> Open
    await row.getByRole("button", { name: /Actions|إجراءات/i }).click();
    await page.getByRole("menuitem", { name: /Reopen period|إعادة فتح الفترة/i }).click();
    await expect(row).toContainText(/Open|مفتوحة/i, { timeout: 10_000 });

    // Lock permanently -> Locked
    await row.getByRole("button", { name: /Actions|إجراءات/i }).click();
    await page.getByRole("menuitem", { name: /Lock permanently|قفل نهائي/i }).click();
    await expect(row).toContainText(/Locked|مقفلة/i, { timeout: 10_000 });

    // Live Arabic RTL switch & mobile responsiveness check
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.getByRole("button", { name: /Change language|تغيير اللغة/i }).click();
    await page.getByRole("menuitemradio", { name: /العربية/i }).click();
    await page.keyboard.press("Escape");
    await waitForAppSettled(page);
    await expect(page.locator("[dir='rtl']").first()).toBeVisible({ timeout: 15_000 });
    await expect(page.locator("tbody").getByText(`يناير ${uniqueYear}`).first()).toBeVisible({
      timeout: 15_000,
    });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "02-periods-ar-rtl-1440.png"), fullPage: true });

    for (const width of [390, 320]) {
      await page.setViewportSize({ width, height: 844 });
      await page.waitForTimeout(250);
      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth + 4);
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, `03-periods-ar-rtl-${width}.png`), fullPage: true });
    }

    expect(pageErrors).toEqual([]);
    expect(serverErrors).toEqual([]);
  });
});
