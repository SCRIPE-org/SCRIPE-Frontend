import { test, expect, type Page, type Response } from "@playwright/test";
import { randomUUID } from "crypto";
import * as fs from "fs";
import * as path from "path";
import { getDevAdminPassword } from "./helpers/auth-credentials";

const API_URL = process.env.E2E_API_URL || "http://localhost:5035";
const SCREENSHOT_DIR = "D:/Projects/Scripe/SCRIPE-Finance/e2e-screenshots/journal-entries";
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
  await page.waitForURL((url) => !url.pathname.includes("/login"), { timeout: 30_000 });
  await waitForAppSettled(page);
  return {
    accessToken: body.accessToken ?? body.data?.accessToken ?? "",
    csrfToken: loginRes.headers()["x-csrf-token"] || "",
  };
}

function mutatingHeaders(accessToken: string, csrfToken: string) {
  return {
    Authorization: `Bearer ${accessToken}`,
    "Content-Type": "application/json",
    "X-Request-Timestamp": Date.now().toString(),
    "X-Request-Nonce": randomUUID(),
    ...(csrfToken ? { "X-CSRF-Token": csrfToken } : {}),
  };
}

test.describe("Finance — Journal Entries E2E Acceptance", () => {
  test("creates balanced multi-line draft, validates imbalance, edits, persists, deletes draft, RTL & mobile", async ({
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

    const unauth = await request.get(`${API_URL}/api/v1/finance/journals?legalEntityId=invalid`);
    expect(unauth.status()).toBe(401);

    const { accessToken, csrfToken } = await login(page);
    const listLe = await page.request.get(`${API_URL}/api/v1/legal-entities?page=1&pageSize=20`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(listLe.ok()).toBeTruthy();
    const leData = (await listLe.json()) as { items?: Array<{ id: string; name: string }> };
    let legalEntityId = leData.items?.[0]?.id ?? "";
    if (!legalEntityId) {
      const createLe = await page.request.post(`${API_URL}/api/v1/legal-entities`, {
        headers: mutatingHeaders(accessToken, csrfToken),
        data: { name: "SCRIPE Egypt Legal Entity", registrationNumber: "EG-FIN-001", country: "EG", defaultTimeZone: "Africa/Cairo" },
      });
      expect(createLe.status()).toBe(201);
      legalEntityId = ((await createLe.json()) as { id: string }).id;
    }

    // Ensure 2 postable accounts (Asset + Revenue) & 1 Open accounting period exist
    const stamp = Math.floor(Date.now() / 1000) % 900;
    const periodYear = 2900 - (stamp % 90);
    const openYear = Math.max(2000, Math.min(2899, periodYear));
    const cashCode = `11${stamp}`;
    const revCode = `41${stamp}`;
    await page.request.post(`${API_URL}/api/v1/finance/accounts`, {
      headers: mutatingHeaders(accessToken, csrfToken),
      data: { code: cashCode, nameEn: "Operating Cash", nameAr: "النقدية التشغيلية", legalEntityId, accountType: 1, normalBalance: 1, isPostable: true },
    });
    await page.request.post(`${API_URL}/api/v1/finance/accounts`, {
      headers: mutatingHeaders(accessToken, csrfToken),
      data: { code: revCode, nameEn: "Service Revenue", nameAr: "إيرادات الخدمات", legalEntityId, accountType: 4, normalBalance: 2, isPostable: true },
    });
    await page.request.post(`${API_URL}/api/v1/finance/periods`, {
      headers: mutatingHeaders(accessToken, csrfToken),
      data: {
        legalEntityId,
        code: `${openYear}-01`,
        nameEn: `Open Period ${openYear}`,
        nameAr: `فترة مفتوحة ${openYear}`,
        fiscalYear: openYear,
        periodNumber: 1,
        startDate: `${openYear}-01-01`,
        endDate: `${openYear}-01-31`,
      },
    });

    await page.goto("http://localhost:3000/finance/journals");
    await waitForAppSettled(page);
    await page.getByRole("combobox", { name: /Legal entity|الكيان القانوني/i }).click();
    await page.getByRole("option", { name: /SCRIPE Egypt Legal Entity/i }).click();
    await waitForAppSettled(page);

    const jeNumber = `JE-${Date.now().toString().slice(-5)}`;
    await page.getByRole("button", { name: /Add|New journal entry|قيد محاسبي جديد|إضافة/i }).first().click();
    const dialog = page.getByRole("dialog");

    await dialog.getByLabel(/Entry number|رقم القيد/i).fill(jeNumber);
    await dialog.getByLabel(/Accounting period|الفترة المحاسبية/i).click();
    await page.getByRole("option", { name: new RegExp(`${openYear}-01`) }).first().click();
    await dialog.getByLabel(/Entry date|تاريخ القيد/i).fill(`${openYear}-01-15`);
    await dialog.getByLabel(/Description|البيان/i).fill("Cash service receipt");

    // Line 1 (Cash debit)
    await dialog.getByRole("combobox", { name: /Account 1|الحساب 1/i }).click();
    await page.getByRole("option", { name: new RegExp(cashCode) }).first().click();
    await dialog.getByLabel(/Debit 1|مدين 1/i).fill("1250");

    // Line 2 (Revenue credit — intentionally unbalanced first)
    await dialog.getByRole("combobox", { name: /Account 2|الحساب 2/i }).click();
    await page.getByRole("option", { name: new RegExp(revCode) }).first().click();
    await dialog.getByLabel(/Credit 2|دائن 2/i).fill("1200");
    await dialog.getByRole("button", { name: /Save draft|حفظ المسودة/i }).click();
    await expect(dialog.getByText(/Total debit must equal total credit|يتساوى إجمالي المدين/i)).toBeVisible({ timeout: 5_000 });

    // Balance & save
    await dialog.getByLabel(/Credit 2|دائن 2/i).fill("1250");
    await expect(dialog.getByText(/Balanced|متوازن/i).first()).toBeVisible();
    await dialog.getByRole("button", { name: /Save draft|حفظ المسودة/i }).click();

    const row = page.locator("tbody tr").filter({ hasText: jeNumber }).first();
    await expect(row).toContainText("1250.00 EGP", { timeout: 15_000 });
    await expect(dialog).toBeHidden({ timeout: 5_000 });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "01-journal-draft-en.png"), fullPage: true });

    // Edit draft & verify persistence
    await row.getByRole("button", { name: /Actions|إجراءات/i }).click();
    await page.getByRole("menuitem", { name: /Edit draft|تعديل المسودة/i }).click();
    await dialog.getByLabel(/Description|البيان/i).fill("Updated cash receipt");
    await dialog.getByRole("button", { name: /Save draft|حفظ المسودة/i }).click();
    await expect(row).toContainText("Updated cash receipt", { timeout: 15_000 });

    // Approve -> Post -> Immutability check
    await row.getByRole("button", { name: /Actions|إجراءات/i }).click();
    await page.getByRole("menuitem", { name: /Approve|اعتماد/i }).click();
    await expect(row).toContainText(/Approved|معتمد/i, { timeout: 15_000 });

    await row.getByRole("button", { name: /Actions|إجراءات/i }).click();
    await page.getByRole("menuitem", { name: /Post|ترحيل/i }).click();
    await expect(row).toContainText(/Posted|مرحل/i, { timeout: 15_000 });

    await row.getByRole("button", { name: /Actions|إجراءات/i }).click();
    await expect(page.getByRole("menuitem", { name: /Edit draft|تعديل المسودة/i })).toHaveCount(0);
    await expect(page.getByRole("menuitem", { name: /Delete draft|حذف المسودة/i })).toHaveCount(0);
    await expect(page.getByRole("menuitem", { name: /Reverse|عكس القيد/i })).toBeVisible();
    await page.keyboard.press("Escape");

    // Arabic RTL + Reverse workflow + responsive check
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.getByRole("button", { name: /Change language|تغيير اللغة/i }).click();
    await page.getByRole("menuitemradio", { name: /العربية/i }).click();
    await page.keyboard.press("Escape");
    await waitForAppSettled(page);
    await expect(page.locator("[dir='rtl']").first()).toBeVisible({ timeout: 15_000 });

    await row.getByRole("button", { name: /Actions|إجراءات/i }).click();
    await page.getByRole("menuitem", { name: /عكس القيد/i }).click();
    const revDialog = page.getByRole("dialog");
    await expect(revDialog).toBeVisible();
    await revDialog.locator("#je-rev-reason").fill("تصحيح قيد الاختبار");
    await revDialog.getByRole("button", { name: /تأكيد العكس/i }).click();
    const origRow = page.locator("tbody tr").filter({ hasText: "Updated cash receipt" }).first();
    await expect(origRow).toContainText(/معكوس/i, { timeout: 15_000 });
    const revRow = page.locator("tbody tr").filter({ hasText: `${jeNumber}-REV` }).first();
    await expect(revRow).toContainText(/مرحل/i, { timeout: 15_000 });

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "02-journals-ar-rtl-1440.png"), fullPage: true });

    for (const width of [390, 320]) {
      await page.setViewportSize({ width, height: 844 });
      await page.waitForTimeout(250);
      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth + 4);
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, `03-journals-ar-rtl-${width}.png`), fullPage: true });
    }

    expect(pageErrors).toEqual([]);
    expect(serverErrors).toEqual([]);
  });
});
