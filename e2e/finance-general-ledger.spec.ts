import { test, expect, type Page, type Response } from "@playwright/test";
import { randomUUID } from "crypto";
import * as fs from "fs";
import * as path from "path";
import { getDevAdminPassword } from "./helpers/auth-credentials";

const API_URL = process.env.E2E_API_URL || "http://localhost:5035";
const SCREENSHOT_DIR = "D:/Projects/Scripe/SCRIPE-Finance/e2e-screenshots/general-ledger";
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

test.describe("Finance — General Ledger E2E Acceptance", () => {
  test("computes opening, posted movements, excludes drafts, drills down into journal entry, RTL & mobile", async ({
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

    const unauth = await request.get(`${API_URL}/api/v1/finance/ledger?legalEntityId=invalid&accountingAccountId=invalid`);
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
      legalEntityId = ((await createLe.json()) as { id: string }).id;
    }

    const baseYear = 2700 + Math.floor((Date.now() / 1000) % 150);
    const suffix = Date.now().toString().slice(-4);
    const cashCode = `11GL${suffix}`;
    const capCode = `31GL${suffix}`;
    const expCode = `51GL${suffix}`;

    const parseId = async (res: { text(): Promise<string> }) => {
      const txt = (await res.text()).trim();
      try {
        const j = JSON.parse(txt) as string | { id?: string };
        return typeof j === "string" ? j : (j.id ?? txt);
      } catch {
        return txt.replace(/^"|"$/g, "");
      }
    };

    const mkAccount = async (code: string, nameEn: string, nameAr: string, accountType: number, normalBalance: number) => {
      const r = await page.request.post(`${API_URL}/api/v1/finance/accounts`, {
        headers: mutatingHeaders(accessToken, csrfToken),
        data: { code, nameEn, nameAr, legalEntityId, accountType, normalBalance, isPostable: true },
      });
      expect(r.status()).toBe(201);
      return parseId(r);
    };
    const cashId = await mkAccount(cashCode, `GL Cash ${suffix}`, `نقدية ${suffix}`, 1, 1);
    const capId = await mkAccount(capCode, `GL Capital ${suffix}`, `رأس مال ${suffix}`, 3, 2);
    const expId = await mkAccount(expCode, `GL Expense ${suffix}`, `مصروف ${suffix}`, 5, 1);

    const mkPeriod = async (code: string, month: number, start: string, end: string) => {
      const r = await page.request.post(`${API_URL}/api/v1/finance/periods`, {
        headers: mutatingHeaders(accessToken, csrfToken),
        data: { legalEntityId, code, nameEn: `Period ${code}`, nameAr: `فترة ${code}`, fiscalYear: baseYear, periodNumber: month, startDate: start, endDate: end },
      });
      expect(r.status()).toBe(201);
      return parseId(r);
    };
    const p1Id = await mkPeriod(`${baseYear}-01`, 1, `${baseYear}-01-01`, `${baseYear}-01-31`);
    const p2Id = await mkPeriod(`${baseYear}-02`, 2, `${baseYear}-02-01`, `${baseYear}-02-28`);

    const createAndPost = async (periodId: string, num: string, date: string, desc: string, drAcc: string, crAcc: string, amt: number, postNow = true) => {
      const c = await page.request.post(`${API_URL}/api/v1/finance/journals`, {
        headers: mutatingHeaders(accessToken, csrfToken),
        data: {
          legalEntityId,
          accountingPeriodId: periodId,
          entryNumber: num,
          entryDate: date,
          description: desc,
          currencyCode: "EGP",
          lines: [
            { accountingAccountId: drAcc, debitAmount: amt, creditAmount: 0 },
            { accountingAccountId: crAcc, debitAmount: 0, creditAmount: amt },
          ],
        },
      });
      expect(c.status()).toBe(201);
      const id = await parseId(c);
      if (postNow) {
        const p = await page.request.post(`${API_URL}/api/v1/finance/journals/${encodeURIComponent(id)}/post`, {
          headers: mutatingHeaders(accessToken, csrfToken),
          data: { idempotencyKey: randomUUID() },
        });
        expect(p.ok()).toBeTruthy();
      }
      return id;
    };

    await createAndPost(p1Id, `GL1-${suffix}`, `${baseYear}-01-10`, "Opening Capital", cashId, capId, 100000, true);
    await createAndPost(p2Id, `GL2-${suffix}`, `${baseYear}-02-05`, "Rent Expense", expId, cashId, 10000, true);
    await createAndPost(p2Id, `GLD-${suffix}`, `${baseYear}-02-08`, "Unposted Draft", cashId, capId, 55555, false);

    await page.goto("http://localhost:3000/finance/ledger");
    await waitForAppSettled(page);
    await page.getByRole("combobox", { name: /Legal entity|الكيان القانوني/i }).click();
    await page.getByRole("option", { name: new RegExp(legalEntityName) }).first().click();
    await waitForAppSettled(page);

    await page.getByRole("combobox", { name: /^Account$|^الحساب$/i }).click();
    await page.getByRole("option", { name: new RegExp(cashCode) }).first().click();
    await page.getByRole("combobox", { name: /Accounting period|الفترة المحاسبية/i }).click();
    await page.getByRole("option", { name: new RegExp(`${baseYear}-02`) }).first().click();
    await waitForAppSettled(page);

    await expect(page.getByText(/100000\.00 EGP/)).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(/90000\.00 EGP/).first()).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(`GLD-${suffix}`)).toHaveCount(0);

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "01-ledger-en-1440.png"), fullPage: true });

    // Drill-down into posted journal entry
    const row = page.locator("tbody tr").filter({ hasText: `GL2-${suffix}` }).first();
    await row.getByRole("button", { name: /View journal|عرض القيد/i }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible({ timeout: 10_000 });
    await expect(dialog).toContainText(`GL2-${suffix}`);
    await expect(dialog).toContainText(expCode);
    await page.keyboard.press("Escape");

    // Arabic RTL + mobile responsiveness
    await page.getByRole("button", { name: /Change language|تغيير اللغة/i }).click();
    await page.getByRole("menuitemradio", { name: /العربية/i }).click();
    await page.keyboard.press("Escape");
    await waitForAppSettled(page);
    await expect(page.locator("[dir='rtl']").first()).toBeVisible({ timeout: 15_000 });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "02-ledger-ar-rtl-1440.png"), fullPage: true });

    for (const width of [390, 320]) {
      await page.setViewportSize({ width, height: 844 });
      await page.waitForTimeout(250);
      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth + 4);
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, `03-ledger-ar-rtl-${width}.png`), fullPage: true });
    }

    expect(pageErrors).toEqual([]);
    expect(serverErrors).toEqual([]);
  });
});
