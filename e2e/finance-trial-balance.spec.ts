import { test, expect, type Page, type Response } from "@playwright/test";
import { randomUUID } from "crypto";
import * as fs from "fs";
import * as path from "path";
import { getDevAdminPassword } from "./helpers/auth-credentials";

const API_URL = process.env.E2E_API_URL || "http://localhost:5035";
const SCREENSHOT_DIR = "D:/Projects/Scripe/SCRIPE-Finance/e2e-screenshots/trial-balance";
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

async function parseId(res: { text(): Promise<string> }) {
  const txt = (await res.text()).trim();
  try {
    const j = JSON.parse(txt) as string | { id?: string };
    return typeof j === "string" ? j : (j.id ?? txt);
  } catch {
    return txt.replace(/^"|"$/g, "");
  }
}

test.describe("Finance — Trial Balance E2E Acceptance", () => {
  test("computes reconciled six-column trial balance, drills down into general ledger, RTL & mobile", async ({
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

    const unauth = await request.get(`${API_URL}/api/v1/finance/trial-balance?legalEntityId=invalid`);
    expect(unauth.status()).toBe(401);

    const { accessToken, csrfToken } = await login(page);
    const listLe = await page.request.get(`${API_URL}/api/v1/legal-entities?page=1&pageSize=20`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(listLe.ok()).toBeTruthy();
    const leData = (await listLe.json()) as { items?: Array<{ id: string; name: string }> };
    let legalEntityId = leData.items?.[0]?.id ?? "";
    const legalEntityName = leData.items?.[0]?.name ?? "SCRIPE Egypt Legal Entity";
    if (!legalEntityId) {
      const createLe = await page.request.post(`${API_URL}/api/v1/legal-entities`, {
        headers: mutatingHeaders(accessToken, csrfToken),
        data: { name: "SCRIPE Egypt Legal Entity", registrationNumber: "EG-FIN-001", country: "EG", defaultTimeZone: "Africa/Cairo" },
      });
      expect(createLe.status()).toBe(201);
      legalEntityId = await parseId(createLe);
    }

    const year = 2500 + Math.floor((Date.now() / 1000) % 180);
    const suffix = Date.now().toString().slice(-4);
    const cashCode = `11TB${suffix}`;
    const capCode = `31TB${suffix}`;
    const expCode = `51TB${suffix}`;

    const mkAcc = async (code: string, nameEn: string, nameAr: string, type: number, nb: number) => {
      const r = await page.request.post(`${API_URL}/api/v1/finance/accounts`, {
        headers: mutatingHeaders(accessToken, csrfToken),
        data: { code, nameEn, nameAr, legalEntityId, accountType: type, normalBalance: nb, isPostable: true },
      });
      expect(r.status()).toBe(201);
      return parseId(r);
    };
    const cashId = await mkAcc(cashCode, `TB Cash ${suffix}`, `نقدية ميزان ${suffix}`, 1, 1);
    const capId = await mkAcc(capCode, `TB Capital ${suffix}`, `رأس مال ميزان ${suffix}`, 3, 2);
    const expId = await mkAcc(expCode, `TB Expense ${suffix}`, `مصروف ميزان ${suffix}`, 5, 1);

    const pRes = await page.request.post(`${API_URL}/api/v1/finance/periods`, {
      headers: mutatingHeaders(accessToken, csrfToken),
      data: {
        legalEntityId,
        code: `${year}-01`,
        nameEn: `TB ${year}-01`,
        nameAr: `فترة ميزان ${year}`,
        fiscalYear: year,
        periodNumber: 1,
        startDate: `${year}-01-01`,
        endDate: `${year}-01-31`,
      },
    });
    expect(pRes.status()).toBe(201);
    const periodId = await parseId(pRes);

    const postEntry = async (num: string, dr: string, cr: string, amt: number) => {
      const c = await page.request.post(`${API_URL}/api/v1/finance/journals`, {
        headers: mutatingHeaders(accessToken, csrfToken),
        data: {
          legalEntityId,
          accountingPeriodId: periodId,
          entryNumber: num,
          entryDate: `${year}-01-10`,
          description: `Entry ${num}`,
          currencyCode: "EGP",
          lines: [
            { accountingAccountId: dr, debitAmount: amt, creditAmount: 0 },
            { accountingAccountId: cr, debitAmount: 0, creditAmount: amt },
          ],
        },
      });
      expect(c.status()).toBe(201);
      const id = await parseId(c);
      const p = await page.request.post(`${API_URL}/api/v1/finance/journals/${encodeURIComponent(id)}/post`, {
        headers: mutatingHeaders(accessToken, csrfToken),
        data: { idempotencyKey: randomUUID() },
      });
      expect(p.ok()).toBeTruthy();
    };

    await postEntry(`TB1-${suffix}`, cashId, capId, 100000);
    await postEntry(`TB2-${suffix}`, expId, cashId, 10000);

    await page.goto("http://localhost:3000/finance/trial-balance");
    await waitForAppSettled(page);
    await page.getByRole("combobox", { name: /Legal entity|الكيان القانوني/i }).click();
    await page.getByRole("option", { name: new RegExp(legalEntityName) }).first().click();
    await page.getByRole("combobox", { name: /Accounting period|الفترة المحاسبية/i }).click();
    await page.getByRole("option", { name: new RegExp(`${year}-01`) }).first().click();
    await waitForAppSettled(page);

    await expect(page.getByText(/Balanced|متوازن/i).first()).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(/100000\.00 EGP/).first()).toBeVisible();
    await expect(page.locator("tbody tr").filter({ hasText: cashCode }).first()).toContainText("90000.00");
    await expect(page.locator("tbody tr").filter({ hasText: expCode }).first()).toContainText("10000.00");
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "01-trial-balance-en-1440.png"), fullPage: true });

    // Drill-down from Cash row to General Ledger
    await page.locator("tbody tr").filter({ hasText: cashCode }).first().getByRole("link", { name: /Ledger|الأستاذ العام/i }).click();
    await waitForAppSettled(page);
    await expect(page).toHaveURL(/\/finance\/ledger\?/, { timeout: 15_000 });

    // Return to Trial Balance for Arabic RTL & responsive checks
    await page.goto("http://localhost:3000/finance/trial-balance");
    await waitForAppSettled(page);
    await page.getByRole("combobox", { name: /Legal entity|الكيان القانوني/i }).click();
    await page.getByRole("option", { name: new RegExp(legalEntityName) }).first().click();
    await waitForAppSettled(page);

    await page.getByRole("button", { name: /Change language|تغيير اللغة/i }).click();
    await page.getByRole("menuitemradio", { name: /العربية/i }).click();
    await page.keyboard.press("Escape");
    await waitForAppSettled(page);
    await expect(page.locator("[dir='rtl']").first()).toBeVisible({ timeout: 15_000 });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "02-trial-balance-ar-rtl-1440.png"), fullPage: true });

    for (const width of [390, 320]) {
      await page.setViewportSize({ width, height: 844 });
      await page.waitForTimeout(250);
      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth + 4);
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, `03-trial-balance-ar-rtl-${width}.png`), fullPage: true });
    }

    expect(pageErrors).toEqual([]);
    expect(serverErrors).toEqual([]);
  });
});
