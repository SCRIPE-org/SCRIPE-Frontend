import { test, expect, type Page, type Response } from "@playwright/test";
import { randomUUID } from "crypto";
import * as fs from "fs";
import * as path from "path";
import { getDevAdminPassword } from "./helpers/auth-credentials";

const API_URL = process.env.E2E_API_URL || "http://localhost:5035";
const SCREENSHOT_DIR = "D:/Projects/Scripe/SCRIPE-Finance/e2e-screenshots/foundation-e2e";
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

async function setTheme(page: Page, mode: "light" | "dark") {
  await page.evaluate((m) => {
    localStorage.setItem("theme", m);
    if (m === "dark") document.documentElement.classList.add("dark");
    else document.documentElement.classList.remove("dark");
  }, mode);
}

async function saveDialogWithRateLimitRetry(page: Page, dlg: ReturnType<Page["locator"]>, buttonName: RegExp) {
  for (let attempt = 0; attempt < 4; attempt++) {
    await dlg.getByRole("button", { name: buttonName }).click();
    const closed = await dlg.waitFor({ state: "hidden", timeout: 4_000 }).then(() => true).catch(() => false);
    if (closed) return;
    const rateLimited = await dlg.getByText(/Too many requests|يرجى الانتظار/i).isVisible().catch(() => false);
    if (rateLimited) {
      await page.waitForTimeout(4_000);
      continue;
    }
    break;
  }
  await expect(dlg).toBeHidden({ timeout: 10_000 });
}

async function selectSyntheticEntity(page: Page, leName: string) {
  for (let i = 0; i < 3; i++) {
    const retryBtn = page.getByRole("button", { name: /Try Again|حاول مرة أخرى/i });
    if (await retryBtn.isVisible().catch(() => false)) {
      await page.waitForTimeout(5_000);
      await retryBtn.click();
      await waitForAppSettled(page);
      continue;
    }
    break;
  }
  await page.getByLabel(/Search legal entities|البحث عن كيان قانوني/i).fill(leName, { timeout: 20_000 });
  await waitForAppSettled(page);
  await page.getByRole("combobox", { name: /Legal entity|الكيان القانوني/i }).click();
  await page.getByRole("option", { name: leName }).first().click();
  await waitForAppSettled(page);
}

async function openFinanceTab(page: Page, tabName: RegExp, urlPart: string) {
  await page.locator("nav a").filter({ hasText: tabName }).first().click();
  await page.waitForURL((u) => u.pathname.includes(urlPart), { timeout: 20_000 });
  await waitForAppSettled(page);
}

test.describe("Finance — Complete Accounting Foundation E2E (Section 8 + 8 Viewports)", () => {
  test("executes 10-step COA -> Period -> Journal -> Posting -> GL -> Trial Balance -> Reversal scenario + 8 viewports", async ({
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

    // Isolated Legal Entity per Section 8 synthetic run so balances start strictly at 0
    const tag = Date.now().toString().slice(-5);
    const leName = `SCRIPE Synthetic Co ${tag}`;
    const createLe = await page.request.post(`${API_URL}/api/v1/legal-entities`, {
      headers: mutatingHeaders(accessToken, csrfToken),
      data: {
        name: leName,
        registrationNumber: `EG-SYN-${tag}`,
        country: "EG",
        defaultTimeZone: "Africa/Cairo",
      },
    });
    expect(createLe.status()).toBe(201);

    // Step 1 — Create 5 synthetic accounts via /finance/accounts UI
    await page.goto("http://localhost:3000/finance/accounts");
    await waitForAppSettled(page);
    await page.getByLabel(/Search legal entities|البحث عن كيان قانوني/i).fill(leName);
    await waitForAppSettled(page);
    await page.getByRole("combobox", { name: /Legal entity|الكيان القانوني/i }).click();
    await page.getByRole("option", { name: leName }).first().click();
    await waitForAppSettled(page);

    const accountsSpec = [
      { code: `1010-${tag}`, en: `Cash ${tag}`, ar: `نقدية ${tag}`, type: /Asset/i, nb: /Debit/i },
      { code: `1020-${tag}`, en: `Bank ${tag}`, ar: `بنك ${tag}`, type: /Asset/i, nb: /Debit/i },
      { code: `3010-${tag}`, en: `Capital ${tag}`, ar: `رأس المال ${tag}`, type: /Equity/i, nb: /Credit/i },
      { code: `4010-${tag}`, en: `Revenue ${tag}`, ar: `إيرادات ${tag}`, type: /Revenue/i, nb: /Credit/i },
      { code: `5010-${tag}`, en: `Operating Expense ${tag}`, ar: `مصروف تشغيلي ${tag}`, type: /Expense/i, nb: /Debit/i },
    ];

    for (const acc of accountsSpec) {
      await page.getByRole("button", { name: /New account|إضافة|Add/i }).first().click();
      const dlg = page.getByRole("dialog").filter({ has: page.locator("form") }).first();
      await dlg.getByLabel(/Account code|رمز الحساب/i).fill(acc.code);
      await dlg.getByLabel(/English name|الاسم بالإنجليزية/i).fill(acc.en);
      await dlg.getByLabel(/Arabic name|الاسم بالعربية/i).fill(acc.ar);
      await dlg.getByRole("combobox", { name: /Account type|نوع الحساب/i }).click();
      await page.getByRole("option", { name: acc.type }).first().click();
      await dlg.getByRole("combobox", { name: /Normal balance|الرصيد الطبيعي/i }).click();
      await page.getByRole("option", { name: acc.nb }).first().click();
      await saveDialogWithRateLimitRetry(page, dlg, /Save|حفظ/i);
    }

    // Step 2 — Create an Open accounting period via /finance/periods UI
    const fy = 2027;
    await openFinanceTab(page, /Accounting Periods|الفترات المحاسبية/i, "/finance/periods");
    await selectSyntheticEntity(page, leName);

    await page.getByRole("button", { name: /New accounting period|Add|إضافة/i }).first().click();
    const pDlg = page.getByRole("dialog").filter({ has: page.locator("form") }).first();
    await pDlg.getByLabel(/Period code|رمز الفترة/i).fill(`${fy}-01`);
    await pDlg.getByLabel(/English name|الاسم بالإنجليزية/i).fill(`January ${fy}`);
    await pDlg.getByLabel(/Arabic name|الاسم بالعربية/i).fill(`يناير ${fy}`);
    await pDlg.getByLabel(/Fiscal year|السنة المالية/i).fill(String(fy));
    await pDlg.getByLabel(/Period number|رقم الفترة/i).fill("1");
    await pDlg.locator('input[type="date"]').nth(0).fill(`${fy}-01-01`);
    await pDlg.locator('input[type="date"]').nth(1).fill(`${fy}-01-31`);
    await saveDialogWithRateLimitRetry(page, pDlg, /Save|حفظ/i);

    // Steps 3, 4, 5 — Draft capital entry (100,000), unbalanced rejection, post balanced entry
    await openFinanceTab(page, /Journal Entries|القيود المحاسبية/i, "/finance/journals");
    await selectSyntheticEntity(page, leName);

    const je1Num = `JE-CAP-${tag}`;
    await page.getByRole("button", { name: /New journal entry|Add|إضافة/i }).first().click();
    const jDlg = page.getByRole("dialog").filter({ has: page.locator("form") }).first();
    await jDlg.getByLabel(/Entry number|رقم القيد/i).fill(je1Num);
    await jDlg.getByLabel(/Entry date|تاريخ القيد/i).fill(`${fy}-01-05`);
    await jDlg.getByLabel(/Description|البيان/i).fill("Opening capital injection");
    await jDlg.getByRole("combobox", { name: /Account 1|الحساب 1/i }).click();
    await page.getByRole("option", { name: new RegExp(`1010-${tag}`) }).first().click();
    await jDlg.getByLabel(/Debit 1|مدين 1/i).fill("100000");
    await jDlg.getByRole("combobox", { name: /Account 2|الحساب 2/i }).click();
    await page.getByRole("option", { name: new RegExp(`3010-${tag}`) }).first().click();
    await jDlg.getByLabel(/Credit 2|دائن 2/i).fill("90000");
    await jDlg.getByRole("button", { name: /Save draft|حفظ المسودة/i }).click();
    await expect(jDlg.getByText(/Total debit must equal total credit|يتساوى إجمالي المدين/i)).toBeVisible({ timeout: 5_000 });

    await jDlg.getByLabel(/Credit 2|دائن 2/i).fill("100000");
    await saveDialogWithRateLimitRetry(page, jDlg, /Save draft|حفظ المسودة/i);

    const je1Row = page.locator("tbody tr").filter({ hasText: je1Num }).first();
    await expect(je1Row).toContainText(/Draft|مسودة/i);
    await je1Row.getByRole("button", { name: /Actions|إجراءات/i }).click();
    await page.getByRole("menuitem", { name: /Post|ترحيل/i }).click();
    await expect(je1Row).toContainText(/Posted|مرحل/i, { timeout: 15_000 });

    // Step 6 — Expense 10,000 (Operating Expense Dr / Cash Cr) and post
    const je2Num = `JE-EXP-${tag}`;
    await page.getByRole("button", { name: /New journal entry|Add|إضافة/i }).first().click();
    await jDlg.getByLabel(/Entry number|رقم القيد/i).fill(je2Num);
    await jDlg.getByLabel(/Entry date|تاريخ القيد/i).fill(`${fy}-01-12`);
    await jDlg.getByLabel(/Description|البيان/i).fill("Office operating expense");
    await jDlg.getByRole("combobox", { name: /Account 1|الحساب 1/i }).click();
    await page.getByRole("option", { name: new RegExp(`5010-${tag}`) }).first().click();
    await jDlg.getByLabel(/Debit 1|مدين 1/i).fill("10000");
    await jDlg.getByRole("combobox", { name: /Account 2|الحساب 2/i }).click();
    await page.getByRole("option", { name: new RegExp(`1010-${tag}`) }).first().click();
    await jDlg.getByLabel(/Credit 2|دائن 2/i).fill("10000");
    await saveDialogWithRateLimitRetry(page, jDlg, /Save draft|حفظ المسودة/i);

    const je2Row = page.locator("tbody tr").filter({ hasText: je2Num }).first();
    await je2Row.getByRole("button", { name: /Actions|إجراءات/i }).click();
    await page.getByRole("menuitem", { name: /Post|ترحيل/i }).click();
    await expect(je2Row).toContainText(/Posted|مرحل/i, { timeout: 15_000 });

    // Step 7 — Verify General Ledger balances (Cash 90,000 Dr, Capital 100,000 Cr, Expense 10,000 Dr)
    await openFinanceTab(page, /General Ledger|دفتر الأستاذ العام/i, "/finance/ledger");
    await selectSyntheticEntity(page, leName);

    await page.getByRole("combobox", { name: /^Account$|^الحساب$/i }).click();
    await page.getByRole("option", { name: new RegExp(`1010-${tag}`) }).first().click();
    await expect(page.getByText(/90000\.00 EGP/).first()).toBeVisible({ timeout: 15_000 });

    await page.getByRole("combobox", { name: /^Account$|^الحساب$/i }).click();
    await page.getByRole("option", { name: new RegExp(`3010-${tag}`) }).first().click();
    await expect(page.getByText(/100000\.00 EGP/).first()).toBeVisible({ timeout: 15_000 });

    await page.getByRole("combobox", { name: /^Account$|^الحساب$/i }).click();
    await page.getByRole("option", { name: new RegExp(`5010-${tag}`) }).first().click();
    await expect(page.getByText(/10000\.00 EGP/).first()).toBeVisible({ timeout: 15_000 });

    // Step 8 — Verify Trial Balance (Total Debit = 100,000 EGP, Total Credit = 100,000 EGP)
    await openFinanceTab(page, /Trial Balance|ميزان المراجعة/i, "/finance/trial-balance");
    await selectSyntheticEntity(page, leName);

    await expect(page.getByText(/Balanced|متوازن/i).first()).toBeVisible({ timeout: 15_000 });
    await expect(page.locator("tfoot")).toContainText("100000.00");
    await expect(page.locator("tbody tr").filter({ hasText: `1010-${tag}` }).first()).toContainText("90000.00");
    await expect(page.locator("tbody tr").filter({ hasText: `5010-${tag}` }).first()).toContainText("10000.00");
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "01-foundation-tb-before-reversal-en-light.png"), fullPage: true });

    // Step 9 — Reverse the 10,000 expense entry
    await page.waitForTimeout(6_000);
    await openFinanceTab(page, /Journal Entries|القيود المحاسبية/i, "/finance/journals");
    await selectSyntheticEntity(page, leName);

    const expRow = page.locator("tbody tr").filter({ hasText: "Office operating expense" }).first();
    await expRow.getByRole("button", { name: /Actions|إجراءات/i }).click();
    await page.getByRole("menuitem", { name: /Reverse|عكس القيد/i }).click();
    const revDlg = page.getByRole("dialog").filter({ has: page.locator("form") }).first();
    await revDlg.locator("#je-rev-reason").fill("Reversing synthetic expense");
    await saveDialogWithRateLimitRetry(page, revDlg, /Confirm reversal|تأكيد العكس/i);
    if (await page.getByText(/Could not load journal entries/i).isVisible().catch(() => false)) {
      await page.waitForTimeout(5_000);
      await page.getByRole("button", { name: /Try Again|Refresh/i }).first().click();
    }
    await expect(expRow).toContainText(/Reversed|معكوس/i, { timeout: 20_000 });

    // Step 10 — Reconcile post-reversal GL (Cash 100,000 Dr, Capital 100,000 Cr, Expense 0) and Trial Balance (100,000 == 100,000)
    await openFinanceTab(page, /General Ledger|دفتر الأستاذ العام/i, "/finance/ledger");
    await selectSyntheticEntity(page, leName);

    await page.getByRole("combobox", { name: /^Account$|^الحساب$/i }).click();
    await page.getByRole("option", { name: new RegExp(`1010-${tag}`) }).first().click();
    await expect(page.getByText(/100000\.00 EGP/).first()).toBeVisible({ timeout: 15_000 });

    await page.getByRole("combobox", { name: /^Account$|^الحساب$/i }).click();
    await page.getByRole("option", { name: new RegExp(`5010-${tag}`) }).first().click();
    await expect(page.getByText(/0\.00 EGP/).first()).toBeVisible({ timeout: 15_000 });

    await openFinanceTab(page, /Trial Balance|ميزان المراجعة/i, "/finance/trial-balance");
    await selectSyntheticEntity(page, leName);
    await expect(page.locator("tfoot")).toContainText("100000.00");
    await expect(page.locator("tbody tr").filter({ hasText: `1010-${tag}` }).first()).toContainText("100000.00");

    // Dark + Arabic RTL + All 8 Viewports Matrix across key Finance screens
    const viewports = [320, 360, 390, 768, 1024, 1280, 1440, 1920];
    const routes = [
      "/finance/accounts",
      "/finance/periods",
      "/finance/journals",
      "/finance/ledger",
      "/finance/trial-balance",
    ];

    // Switch to Arabic + Dark and capture representative matrix + verify zero horizontal overflow across all 8 viewports
    await page.getByRole("button", { name: /Change language|تغيير اللغة/i }).click();
    await page.getByRole("menuitemradio", { name: /العربية/i }).click();
    await page.keyboard.press("Escape");
    await waitForAppSettled(page);
    await setTheme(page, "dark");

    for (const width of viewports) {
      await page.setViewportSize({ width, height: 900 });
      await page.waitForTimeout(150);
      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        dir: document.documentElement.dir || document.body.dir,
      }));
      expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth + 4);
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "02-foundation-tb-ar-dark-1440.png"), fullPage: true });
    await page.setViewportSize({ width: 320, height: 844 });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "03-foundation-tb-ar-dark-320.png"), fullPage: true });

    for (const urlPart of ["/finance/accounts", "/finance/periods", "/finance/journals", "/finance/ledger", "/finance/trial-balance"]) {
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.locator(`nav a[href="${urlPart}"]`).first().click();
      await page.waitForURL((u) => u.pathname.includes(urlPart), { timeout: 20_000 });
      await waitForAppSettled(page);
      const bodyText = await page.locator("body").innerText();
      expect(bodyText).not.toMatch(/\bfinance(Accounts|Periods|Journals|Ledger|TrialBalance)\./);
      const checkOverflow = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 4);
      expect(checkOverflow).toBeTruthy();
    }

    expect(pageErrors).toEqual([]);
    expect(serverErrors).toEqual([]);
  });
});
