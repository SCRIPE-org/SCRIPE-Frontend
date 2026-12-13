import { test, expect, type Page, type Response } from "@playwright/test";
import { randomUUID } from "crypto";
import * as fs from "fs";
import * as path from "path";
import { getDevAdminPassword } from "./helpers/auth-credentials";

const API_URL = process.env.E2E_API_URL || "http://localhost:5035";
const SCREENSHOT_DIR = "D:/Projects/Scripe/SCRIPE-Finance/e2e-screenshots/chart-of-accounts";
const ADMIN_EMAIL = "seif@scripe.org";

fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

async function waitForAppSettled(page: Page) {
  await page.waitForLoadState("domcontentloaded");
  await page.waitForLoadState("networkidle", { timeout: 10_000 }).catch(() => {});
}

async function loginAndCaptureAuth(page: Page) {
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
  expect(loginRes.ok(), `Login failed: ${loginRes.status()}`).toBeTruthy();

  const headers = loginRes.headers();
  const csrfToken = headers["x-csrf-token"] || "";
  const body = (await loginRes.json()) as { accessToken?: string; data?: { accessToken?: string } };
  const accessToken = body.accessToken ?? body.data?.accessToken ?? "";

  await page.waitForURL((url) => !url.pathname.includes("/login"), { timeout: 30_000 });
  await waitForAppSettled(page);

  return { accessToken, csrfToken };
}

test.describe("Finance — Chart of Accounts E2E Acceptance", () => {
  test("full lifecycle: legal entity scope, hierarchy create/edit, validation, deactivate/activate, RTL/LTR, responsive", async ({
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

    // 1. Verify unauthenticated API fails closed with 401
    const unauth = await request.get(`${API_URL}/api/v1/finance/accounts?legalEntityId=invalid`);
    expect(unauth.status()).toBe(401);

    // 2. Authenticate via UI & bootstrap a Legal Entity in isolated scripe_e2e DB
    const { accessToken, csrfToken } = await loginAndCaptureAuth(page);
    expect(accessToken).toBeTruthy();

    // Ensure at least one Legal Entity exists
    const listLe = await page.request.get(`${API_URL}/api/v1/legal-entities?page=1&pageSize=20`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(listLe.ok(), `GET /legal-entities failed ${listLe.status()}: ${await listLe.text()}`).toBeTruthy();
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
      expect(createLe.status(), `Create LegalEntity failed: ${await createLe.text()}`).toBe(201);
    }

    // 3. Navigate to /finance/accounts
    await page.goto("http://localhost:3000/finance/accounts");
    await waitForAppSettled(page);
    await expect(page.getByRole("combobox", { name: /Legal entity|الكيان القانوني/i })).toBeVisible({
      timeout: 20_000,
    });

    // Empty state before legal entity selection
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "01-choose-legal-entity-en.png"), fullPage: true });

    // Select the first legal entity
    await page.getByRole("combobox", { name: /Legal entity|الكيان القانوني/i }).click();
    await page.getByRole("option", { name: /SCRIPE Egypt Legal Entity/i }).click();
    await waitForAppSettled(page);

    // 4. Create root grouping account (1000 Assets / الأصول)
    const codeSuffix = Date.now().toString().slice(-3);
    const rootCode = `1${codeSuffix}`;
    const childCode = `1${codeSuffix}1`;

    const addBtn = page.getByRole("button", { name: /Add|New account|حساب جديد|إضافة/i }).first();
    await addBtn.click();

    await page.getByLabel(/Account code|كود الحساب/i).fill(rootCode);
    await page.getByLabel(/English name|الاسم بالإنجليزية/i).fill("Assets");
    await page.getByLabel(/Arabic name|الاسم بالعربية/i).fill("الأصول");
    // Uncheck "Available for posting" switch so root grouping account cannot be posted to
    const postableSwitch = page.getByRole("switch", { name: /Available for posting|متاح للترحيل/i });
    if ((await postableSwitch.getAttribute("aria-checked")) === "true") {
      await postableSwitch.click();
    }
    await page.getByRole("dialog").getByRole("button", { name: /Save|حفظ/i }).click();

    const rootRow = page.locator("tbody tr").filter({ hasText: rootCode }).first();
    await expect(rootRow).toBeVisible({ timeout: 15_000 });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "02-root-account-created-en.png"), fullPage: true });

    // 4b. Create child postable account using Add child action
    await rootRow.getByRole("button", { name: /Actions|إجراءات/i }).click();
    await page.getByRole("menuitem", { name: /Add child|إضافة حساب فرعي/i }).click();
    await page.getByLabel(/Account code|كود الحساب/i).fill(childCode);
    await page.getByLabel(/English name|الاسم بالإنجليزية/i).fill("Cash On Hand");
    await page.getByLabel(/Arabic name|الاسم بالعربية/i).fill("النقدية بالخزينة");
    const childPostableSwitch = page.getByRole("switch", { name: /Available for posting|متاح للترحيل/i });
    if ((await childPostableSwitch.getAttribute("aria-checked")) !== "true") {
      await childPostableSwitch.click();
    }
    await page.getByRole("dialog").getByRole("button", { name: /Save|حفظ/i }).click();
    await waitForAppSettled(page);

    // 4c. Drill down into children of root account and verify child Cash On Hand
    await rootRow.getByRole("button", { name: /Actions|إجراءات/i }).click();
    await page.getByRole("menuitem", { name: /View children|الأبناء/i }).click();
    await waitForAppSettled(page);
    const childRow = page.locator("tbody tr").filter({ hasText: childCode }).first();
    await expect(childRow).toContainText("Cash On Hand", { timeout: 15_000 });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "02b-child-account-drilldown-en.png"), fullPage: true });

    // 4d. Edit child account name and verify update + deactivation/reactivation
    await childRow.getByRole("button", { name: /Actions|إجراءات/i }).click();
    await page.getByRole("menuitem", { name: /Edit|تعديل/i }).click();
    await page.getByLabel(/English name|الاسم بالإنجليزية/i).fill("Main Cash");
    await page.getByRole("dialog").getByRole("button", { name: /Save|حفظ/i }).click();
    await expect(childRow).toContainText("Main Cash", { timeout: 15_000 });

    await childRow.getByRole("button", { name: /Actions|إجراءات/i }).click();
    await page.getByRole("menuitem", { name: /Deactivate|تعطيل/i }).click();
    await expect(childRow).toContainText(/Inactive|غير نشط/i, { timeout: 10_000 });
    await childRow.getByRole("button", { name: /Actions|إجراءات/i }).click();
    await page.getByRole("menuitem", { name: /Activate|تفعيل/i }).click();
    await expect(childRow).toContainText(/Active|نشط/i, { timeout: 10_000 });

    // Return to Root accounts
    await page.getByRole("button", { name: /Root accounts|الحسابات الرئيسية/i }).click();
    await waitForAppSettled(page);

    // 5. Reload page and verify persistence from PostgreSQL
    await page.reload();
    await waitForAppSettled(page);
    await page.getByRole("combobox", { name: /Legal entity|الكيان القانوني/i }).click();
    await page.getByRole("option", { name: /SCRIPE Egypt Legal Entity/i }).click();
    await waitForAppSettled(page);
    await expect(page.locator("tbody tr").filter({ hasText: rootCode }).first()).toBeVisible({ timeout: 15_000 });

    // 6. Test duplicate code rejection in real UI
    await page.getByRole("button", { name: /Add|New account|حساب جديد|إضافة/i }).first().click();
    await page.getByLabel(/Account code|كود الحساب/i).fill(rootCode);
    await page.getByLabel(/English name|الاسم بالإنجليزية/i).fill("Duplicate Assets");
    await page.getByLabel(/Arabic name|الاسم بالعربية/i).fill("أصول مكررة");
    await page.getByRole("dialog").getByRole("button", { name: /Save|حفظ/i }).click();
    await expect(page.getByText(/already exists|مستخدم بالفعل/i).first()).toBeVisible({ timeout: 10_000 });
    await page.getByRole("dialog").getByRole("button", { name: /Cancel|إلغاء/i }).click();

    // 7. Responsive & Arabic RTL verification via live language switcher (1440px & 390px/320px)
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.getByRole("button", { name: /Change language|تغيير اللغة/i }).click();
    await page.getByRole("menuitemradio", { name: /العربية/i }).click();
    await page.keyboard.press("Escape");
    await waitForAppSettled(page);
    await expect(page.locator("[dir='rtl']").first()).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole("columnheader", { name: "اسم الحساب" })).toBeVisible({ timeout: 10_000 });
    await expect(page.locator("tbody").getByText("الأصول").first()).toBeVisible({ timeout: 15_000 });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "03-accounts-ar-rtl-1440.png"), fullPage: true });

    // Switch to dark mode in Arabic RTL and capture
    const darkBtn = page.getByRole("button", { name: /Switch to dark mode|الوضع الداكن|الداكن/i });
    if (await darkBtn.count()) {
      await darkBtn.first().click();
      await page.waitForTimeout(250);
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, "03b-accounts-ar-dark-1440.png"), fullPage: true });
    }

    // Check mobile 390px and 320px overflow
    for (const width of [390, 320]) {
      await page.setViewportSize({ width, height: 844 });
      await page.waitForTimeout(300);
      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      expect(
        overflow.scrollWidth,
        `Horizontal overflow at ${width}px: ${overflow.scrollWidth} > ${overflow.innerWidth}`,
      ).toBeLessThanOrEqual(overflow.innerWidth + 4);
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, `04-accounts-ar-rtl-${width}.png`), fullPage: true });
    }

    expect(pageErrors, "Zero uncaught pageerrors").toEqual([]);
    expect(serverErrors, "Zero 5xx HTTP responses").toEqual([]);
  });
});
