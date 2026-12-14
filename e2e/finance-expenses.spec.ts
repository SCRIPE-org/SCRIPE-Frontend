import { test, expect, type Page, type Response } from "@playwright/test";
import { randomUUID } from "crypto";
import * as fs from "fs";
import * as path from "path";
import { getDevAdminPassword } from "./helpers/auth-credentials";

const API_URL = process.env.E2E_API_URL || "http://localhost:5035";
const SCREENSHOT_DIR = "D:/Projects/Scripe/SCRIPE-Finance/e2e-screenshots/expenses";
const ADMIN_EMAIL = "seif@scripe.org";

fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

// Minimal valid 1x1 PNG bytes for real receipt attachment magic-byte verification
const PNG_RECEIPT_BYTES = Buffer.from(
  "89504e470d0a1a0a0000000d4948445200000001000000010802000000907753de0000000c4944415408d763f8ffff3f0005fe02fea73581840000000049454e44ae426082",
  "hex",
);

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

function authHeaders(accessToken: string, csrfToken?: string) {
  return {
    Authorization: `Bearer ${accessToken}`,
    "Content-Type": "application/json",
    "X-Request-Timestamp": Date.now().toString(),
    "X-Request-Nonce": randomUUID(),
    ...(csrfToken ? { "X-CSRF-Token": csrfToken } : {}),
  };
}

async function setTheme(page: Page, mode: "light" | "dark") {
  await page.evaluate((m) => {
    localStorage.setItem("theme", m);
    if (m === "dark") document.documentElement.classList.add("dark");
    else document.documentElement.classList.remove("dark");
  }, mode);
}

async function checkNoHorizontalOverflow(page: Page, contextLabel: string) {
  const overflow = await page.evaluate(() => {
    const doc = document.documentElement;
    return doc.scrollWidth - window.innerWidth;
  });
  expect(overflow, `Horizontal overflow at ${contextLabel}: ${overflow}px`).toBeLessThanOrEqual(2);
}

test.describe("Finance — Phase 6 Expenses Management Complete E2E", () => {
  test("executes Category -> 5000 EGP Paid Expense + Receipt -> Submit -> Approve -> Post -> GL/TB/Reports + Outstanding Expense + 8 Viewports EN/AR Light/Dark", async ({
    page,
  }) => {
    test.setTimeout(300_000);
    const pageErrors: string[] = [];
    const serverErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(`${err.name}: ${err.message}`));
    page.on("response", (res: Response) => {
      if (res.status() >= 500 && !res.url().includes("favicon")) {
        serverErrors.push(`${res.status()} ${res.request().method()} ${res.url()}`);
      }
    });

    const { accessToken, csrfToken } = await login(page);
    const tag = Date.now().toString().slice(-5);
    const leName = `SCRIPE Exp E2E ${tag}`;

    // Provision isolated legal entity, open period, accounts, branch & department
    const createLe = await page.request.post(`${API_URL}/api/v1/legal-entities`, {
      headers: authHeaders(accessToken, csrfToken),
      data: {
        name: leName,
        registrationNumber: `EG-EXP-${tag}`,
        country: "EG",
        defaultTimeZone: "Africa/Cairo",
      },
    });
    expect(createLe.status()).toBe(201);
    const leJson = (await createLe.json()) as { id?: string } | string;
    const leId = typeof leJson === "string" ? leJson : leJson.id!;

    const periodRes = await page.request.post(`${API_URL}/api/v1/finance/periods`, {
      headers: authHeaders(accessToken, csrfToken),
      data: {
        legalEntityId: leId,
        code: "2026-12",
        nameEn: "December 2026",
        nameAr: "ديسمبر 2026",
        fiscalYear: 2026,
        periodNumber: 12,
        startDate: "2026-12-01",
        endDate: "2026-12-31",
      },
    });
    expect(periodRes.ok(), await periodRes.text()).toBeTruthy();

    const suffix = tag.slice(-3);
    for (const acc of [
      { code: `11${suffix}`, nameEn: "Cash on Hand", nameAr: "نقدية بالصندوق", accountType: 1, normalBalance: 1, isPostable: true, isActive: true },
      { code: `21${suffix}`, nameEn: "Accounts Payable Control", nameAr: "حسابات دائنة", accountType: 2, normalBalance: 2, isPostable: true, isActive: true },
      { code: `51${suffix}`, nameEn: "Office Operating Expense", nameAr: "مصروفات تشغيل مكتبية", accountType: 5, normalBalance: 1, isPostable: true, isActive: true },
    ]) {
      const accRes = await page.request.post(`${API_URL}/api/v1/finance/accounts`, {
        headers: authHeaders(accessToken, csrfToken),
        data: { legalEntityId: leId, ...acc },
      });
      expect(accRes.ok(), `${acc.code}: ${await accRes.text()}`).toBeTruthy();
    }

    // 1. Open Expense Categories screen and create "Office Expenses"
    await setTheme(page, "light");
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`http://localhost:3000/finance/expenses/categories?legalEntityId=${encodeURIComponent(leId)}`);
    await waitForAppSettled(page);

    await page.getByRole("button", { name: /New Category|فئة جديدة/i }).click();
    const dlg = page.locator("[role='dialog']").first();
    await expect(dlg).toBeVisible();
    await dlg.locator("#cat-code").fill(`OFF-${tag}`);
    await dlg.locator("#cat-name-en").fill("Office Expenses");
    await dlg.locator("#cat-name-ar").fill("مصروفات مكتبية");
    await dlg.getByRole("button", { name: /^Save$|^حفظ$/i }).click();
    await expect(dlg).toBeHidden({ timeout: 15_000 });
    await expect(page.getByText("Office Expenses")).toBeVisible({ timeout: 10_000 });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "01-categories-en-light-1440.png"), fullPage: true });

    // 2. Navigate to New Expense via sub-nav (SPA) and create 5,000 EGP Paid expense with receipt attachment
    await page.locator("main").getByRole("link", { name: /^New Expense$|^مصروف جديد$/i }).first().click();
    await waitForAppSettled(page);
    await expect(page.locator("#exp-date")).toBeVisible({ timeout: 15_000 });

    await page.locator("#exp-date").fill("2026-12-10");
    await page.locator("#exp-category").click();
    await page.getByRole("option", { name: /Office Expenses/i }).first().click();
    await page.locator("#exp-payee").fill("Al-Ahram Stationery");
    await page.locator("#exp-ref").fill(`INV-${tag}`);
    await page.locator("#exp-desc").fill("Q4 Office stationery and printing supplies");

    await page.locator("#exp-settlement").click();
    await page.getByRole("option", { name: /Cash on Hand/i }).first().click();

    const receiptPath = path.join(SCREENSHOT_DIR, `tmp-receipt-${tag}.png`);
    fs.writeFileSync(receiptPath, PNG_RECEIPT_BYTES);
    await page.locator("#exp-receipt").setInputFiles(receiptPath);

    await page.locator("input[type='number'][min='0.01']").first().fill("5000");
    await page.getByRole("button", { name: /Save & Submit|حفظ وتقديم/i }).click();

    await page.waitForURL((u) => /\/finance\/expenses\/[^/]+$/.test(u.pathname) && !u.pathname.endsWith("/new"), {
      timeout: 20_000,
    });
    await waitForAppSettled(page);
    await expect(page.getByText("5000.00 EGP").first()).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText(`tmp-receipt-${tag}.png`).first()).toBeVisible();

    // 3. Approve -> Post to Accounting
    await page.getByRole("button", { name: /^Approve$|^اعتماد$/i }).click();
    await page.locator("[role='dialog']").getByRole("button", { name: /Confirm|تأكيد/i }).click();
    await waitForAppSettled(page);

    await page.getByRole("button", { name: /Post to Accounting|ترحيل للمحاسبة/i }).click();
    await page.locator("[role='dialog']").getByRole("button", { name: /Confirm|تأكيد/i }).click();
    await waitForAppSettled(page);

    await expect(page.getByText(/Posted to Accounting|تم الترحيل إلى المحاسبة/i).first()).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(/JE-EXP-/).first()).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "02-expense-posted-en-light-1440.png"), fullPage: true });

    // Extract expense ID from URL and verify duplicate posting blocked via API
    const postedExpenseId = decodeURIComponent(page.url().split("/").pop()!.split("?")[0]);
    const dupPostRes = await page.request.post(`${API_URL}/api/v1/finance/expenses/${encodeURIComponent(postedExpenseId)}/post`, {
      headers: authHeaders(accessToken, csrfToken),
      data: {},
    });
    expect(dupPostRes.status()).toBe(409);

    // 4. Create & post a 2,500 EGP Deferred/Outstanding expense via Accounts Payable Control (SPA sub-nav)
    await page.locator("main").getByRole("link", { name: /^New Expense$|^مصروف جديد$/i }).first().click();
    await waitForAppSettled(page);
    await expect(page.locator("#exp-date")).toBeVisible({ timeout: 15_000 });
    await page.locator("#exp-date").fill("2026-12-11");
    await page.locator("#exp-category").click();
    await page.getByRole("option", { name: /Office Expenses/i }).first().click();
    await page.locator("#exp-desc").fill("Internet & Telecom monthly deferred bill");
    await page.locator("#exp-mode").click();
    await page.getByRole("option", { name: /Deferred|آجل/i }).first().click();
    await page.locator("#exp-settlement").click();
    await page.getByRole("option", { name: /Accounts Payable Control/i }).first().click();
    await page.locator("input[type='number'][min='0.01']").first().fill("2500");
    await page.getByRole("button", { name: /Save & Submit|حفظ وتقديم/i }).click();
    await page.waitForURL((u) => /\/finance\/expenses\/[^/]+$/.test(u.pathname) && !u.pathname.endsWith("/new"), {
      timeout: 20_000,
    });
    await waitForAppSettled(page);
    await page.getByRole("button", { name: /^Approve$|^اعتماد$/i }).click();
    await page.locator("[role='dialog']").getByRole("button", { name: /Confirm|تأكيد/i }).click();
    await waitForAppSettled(page);
    await page.getByRole("button", { name: /Post to Accounting|ترحيل للمحاسبة/i }).click();
    await page.locator("[role='dialog']").getByRole("button", { name: /Confirm|تأكيد/i }).click();
    await waitForAppSettled(page);
    await expect(page.getByText(/Outstanding|مستحق/i).first()).toBeVisible();

    // 5. Verify Trial Balance reconciliation (5000 + 2500 = 7500.00 EGP) via FinanceNav
    await page.locator("main").getByRole("link", { name: /^Trial Balance$|^ميزان المراجعة$/i }).first().click();
    await waitForAppSettled(page);
    await page.getByLabel(/Search legal entities|البحث عن كيان قانوني/i).fill(leName, { timeout: 20_000 });
    await waitForAppSettled(page);
    await page.getByRole("combobox", { name: /Legal entity|الكيان القانوني/i }).click();
    await page.getByRole("option", { name: leName }).first().click();
    await waitForAppSettled(page);
    await expect(page.locator("tfoot")).toContainText("7500.00", { timeout: 15_000 });

    // 6. Switch to Arabic Dark RTL via real language switcher & verify Overview + Reports + 8 viewports
    await page.getByRole("button", { name: /Change language|تغيير اللغة/i }).click();
    await page.getByRole("menuitemradio", { name: /العربية/i }).click();
    await page.keyboard.press("Escape");
    await waitForAppSettled(page);
    await setTheme(page, "dark");

    await page.locator('nav a[href="/finance/expenses"]').first().click();
    await page.waitForURL((u) => u.pathname === "/finance/expenses", { timeout: 20_000 });
    await waitForAppSettled(page);

    const legalCombo = page.getByRole("combobox", { name: /Legal entity|الكيان القانوني/i }).first();
    await legalCombo.click();
    await page.getByRole("option", { name: leName }).first().click();
    await waitForAppSettled(page);

    await expect.poll(() => page.evaluate(() => document.documentElement.dir)).toBe("rtl");
    const arOverviewText = await page.locator("body").innerText();
    expect(arOverviewText).toContain("إدارة المصروفات");
    expect(arOverviewText).toContain("مصروفات مكتبية");
    expect(arOverviewText).not.toMatch(/\bfinanceExpenses\./);

    const viewports = [320, 360, 390, 768, 1024, 1280, 1440, 1920];
    for (const width of viewports) {
      await page.setViewportSize({ width, height: 900 });
      await checkNoHorizontalOverflow(page, `overview-ar-dark-${width}`);
      if (width === 320 || width === 390 || width === 1440) {
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, `03-overview-ar-dark-${width}.png`), fullPage: true });
      }
    }

    await page.locator("main").getByRole("link", { name: /Reports|التقارير/i }).first().click();
    await page.waitForURL((u) => u.pathname.includes("/finance/expenses/reports"), { timeout: 20_000 });
    await waitForAppSettled(page);
    const arReportsText = await page.locator("body").innerText();
    expect(arReportsText).not.toMatch(/\bfinanceExpenses\./);
    await page.setViewportSize({ width: 1440, height: 900 });
    await checkNoHorizontalOverflow(page, "reports-ar-dark-1440");
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "04-reports-ar-dark-1440.png"), fullPage: true });

    // Restore English LTR preference for deterministic subsequent E2E runs
    await page.getByRole("button", { name: /Change language|تغيير اللغة/i }).click();
    await page.getByRole("menuitemradio", { name: /English/i }).click();
    await page.keyboard.press("Escape");
    await waitForAppSettled(page);

    fs.rmSync(receiptPath, { force: true });
    expect(pageErrors).toEqual([]);
    expect(serverErrors).toEqual([]);
  });
});
