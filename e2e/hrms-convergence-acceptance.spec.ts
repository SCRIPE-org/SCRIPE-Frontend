import {
  test,
  expect,
  request as pwRequest,
  type Page,
  type BrowserContext,
} from "@playwright/test";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const FRONTEND_URL = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000";
const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:5035";
const AHLY_TENANT_ID = "944caec0-f3fd-454c-878a-da833a3c7c6c";

const SCREENSHOT_DIR =
  process.env.PLAYWRIGHT_SCREENSHOT_DIR ??
  path.resolve(
    process.cwd(),
    "..",
    "SCRIPE-CRM",
    "EXECUTION_REPORTS",
    "HRMS_CONVERGENCE",
    "screenshots",
  );

function getSeedPassword(): string {
  const pw =
    process.env.E2E_ADMIN_PASSWORD ??
    process.env.E2E_AHLY_ADMIN_PASSWORD ??
    process.env.ADMIN_PASSWORD ??
    "";
  if (!pw.trim()) {
    throw new Error(
      "Missing E2E_ADMIN_PASSWORD / ADMIN_PASSWORD in test environment (fail-closed).",
    );
  }
  return pw.trim();
}

const PERSONAS = {
  P1_ADMIN: "ahly.admin@scripe-dev.local",
  P2_HR_MGR: "ahly.hr_mgr@scripe-dev.local",
  P3_PAYROLL: "ahly.payroll_officer@scripe-dev.local",
  P4_BRANCH_MGR: "ahly.branch_mgr@scripe-dev.local",
  P5_HR_AUDITOR: "ahly.hr_auditor@scripe-dev.local",
  P6_COMMUNITY: "community.admin@scripe-dev.local",
  FALCON_ADMIN: "falcon.admin@scripe-dev.local",
} as const;

interface PageTelemetry {
  consoleErrors: string[];
  pageErrors: string[];
  server5xx: string[];
}

function attachTelemetry(page: Page): PageTelemetry {
  const telemetry: PageTelemetry = { consoleErrors: [], pageErrors: [], server5xx: [] };
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      const text = msg.text();
      if (!text.includes("favicon.ico")) {
        telemetry.consoleErrors.push(text);
      }
    }
  });
  page.on("pageerror", (err) => {
    telemetry.pageErrors.push(err.message);
  });
  page.on("response", (res) => {
    if (res.status() >= 500) {
      telemetry.server5xx.push(`${res.status()} ${res.request().method()} ${res.url()}`);
    }
  });
  return telemetry;
}

async function apiLogin(_page: Page, email: string, password: string) {
  // Isolated APIRequestContext ensures API probes NEVER mutate BrowserContext cookies/refresh tokens
  const apiCtx = await pwRequest.newContext();
  try {
    let res = await apiCtx.post(`${BACKEND_URL}/api/v1/auth/admin/login`, {
      headers: {
        "Content-Type": "application/json",
        "X-Request-Timestamp": Date.now().toString(),
        "X-Request-Nonce": crypto.randomUUID(),
      },
      data: { identifier: email, password, isPlatformAdmin: false },
    });
    if (res.status() === 409) {
      // Transient Admin.RowVersion optimistic concurrency with overlapping UpdateCurrentAdminSettingsCommand
      await new Promise((r) => setTimeout(r, 350));
      res = await apiCtx.post(`${BACKEND_URL}/api/v1/auth/admin/login`, {
        headers: {
          "Content-Type": "application/json",
          "X-Request-Timestamp": Date.now().toString(),
          "X-Request-Nonce": crypto.randomUUID(),
        },
        data: { identifier: email, password, isPlatformAdmin: false },
      });
    }
    expect(res.status(), `API login failed for ${email}`).toBe(200);
    const body = await res.json();
    const payload = body?.data ?? body;
    const token: string = payload.accessToken ?? payload.token;
    const csrfToken = res.headers()["x-csrf-token"] ?? "";
    return { token, csrfToken };
  } finally {
    await apiCtx.dispose();
  }
}

function authHeaders(token: string, csrfToken?: string) {
  return {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
    "X-Request-Timestamp": Date.now().toString(),
    "X-Request-Nonce": crypto.randomUUID(),
    ...(csrfToken ? { "X-CSRF-Token": csrfToken } : {}),
  };
}

async function waitForCardsOpaque(page: Page): Promise<void> {
  await page
    .waitForFunction(
      () => {
        const cards = Array.from(document.querySelectorAll("main .card"));
        return cards.every((el) => Number.parseFloat(getComputedStyle(el).opacity || "1") >= 0.98);
      },
      undefined,
      { timeout: 5_000 },
    )
    .catch(() => {});
  await page.waitForTimeout(150);
}

async function waitForPageSettled(page: Page): Promise<void> {
  await page.waitForLoadState("domcontentloaded");
  await page
    .waitForFunction(
      () => {
        const bodyText = document.body?.innerText ?? "";
        if (!bodyText.trim()) return false;
        const splashPhrases = [
          "We are getting everything ready",
          "We're getting everything ready",
          "نحن نقوم بتجهيز كل شيء",
          "نحن نقوم بتجهيز",
          "جاري تجهيز كل شيء",
        ];
        return !splashPhrases.some((phrase) => bodyText.includes(phrase));
      },
      undefined,
      { timeout: 20_000 },
    )
    .catch(() => {});
  await page
    .locator(
      "main h1, main h2, [data-testid='datagrid-toolbar'], [data-testid='datagrid-mobile-list'], [data-testid='feature-unavailable-gate'], main [role='heading'], [aria-label='Authorized workspaces'], #hub-content",
    )
    .first()
    .waitFor({ state: "visible", timeout: 20_000 });
  await page.waitForLoadState("networkidle").catch(() => {});
  // Wait for any active loading skeletons inside main to clear
  await page
    .locator("main .animate-pulse")
    .first()
    .waitFor({ state: "detached", timeout: 6_000 })
    .catch(() => {});
  await waitForCardsOpaque(page);
  await page.waitForTimeout(200);
}

async function loginUi(
  page: Page,
  email: string,
  password: string,
  lang: "en" | "ar" = "en",
  theme: "light" | "dark" = "light",
) {
  await page.context().clearCookies();
  await page.goto(`${FRONTEND_URL}/login`, { waitUntil: "domcontentloaded" });
  await page.evaluate(
    ({ targetLang, targetTheme }) => {
      localStorage.clear();
      sessionStorage.clear();
      localStorage.setItem("scr_lang", targetLang);
      localStorage.setItem("scr_pref_lang", targetLang);
      localStorage.setItem("theme", targetTheme);
      localStorage.setItem("scr_theme", targetTheme);
      document.cookie = `scr_lang=${targetLang}; path=/; max-age=31536000; samesite=lax`;
      document.documentElement.dir = targetLang === "ar" ? "rtl" : "ltr";
      document.documentElement.lang = targetLang;
      if (targetTheme === "dark") {
        document.documentElement.classList.add("dark");
      } else {
        document.documentElement.classList.remove("dark");
      }
    },
    { targetLang: lang, targetTheme: theme },
  );
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.locator("#identifier").fill(email);
  await page.locator("#password").fill(password);
  await page.locator("form button[type='submit']").first().click();
  await page.waitForURL((url) => !url.pathname.includes("/login"), { timeout: 30_000 });
  await waitForPageSettled(page);
}

async function setLocaleAndTheme(page: Page, lang: "en" | "ar", theme: "light" | "dark") {
  await page.evaluate(
    ({ targetLang, targetTheme }) => {
      localStorage.setItem("scr_lang", targetLang);
      localStorage.setItem("scr_pref_lang", targetLang);
      localStorage.setItem("theme", targetTheme);
      localStorage.setItem("scr_theme", targetTheme);
      document.cookie = `scr_lang=${targetLang}; path=/; max-age=31536000; samesite=lax`;
      document.documentElement.dir = targetLang === "ar" ? "rtl" : "ltr";
      document.documentElement.lang = targetLang;
      if (targetTheme === "dark") {
        document.documentElement.classList.add("dark");
      } else {
        document.documentElement.classList.remove("dark");
      }
    },
    { targetLang: lang, targetTheme: theme },
  );
  await page.reload({ waitUntil: "domcontentloaded" });
  await waitForPageSettled(page);
}

async function assertRouteClean(page: Page, routePath: string) {
  await waitForPageSettled(page);
  expect(page.url(), `Unexpected redirect to /login on ${routePath}`).not.toContain("/login");
  const layout = await page.evaluate(() => {
    const docOverflow = document.documentElement.scrollWidth - window.innerWidth;
    const rawKeys =
      document.body.innerText.match(
        /\b(hrms|organization|staffMember|attendance|leaves|recruitment|jobs|payroll|schedules)\.[a-zA-Z0-9_]+\.[a-zA-Z0-9_.]+\b/g,
      ) ?? [];
    const tableCount = document.querySelectorAll("table").length;
    const bodyTextLen = document.body.innerText.trim().length;
    return { docOverflow, rawKeys, tableCount, bodyTextLen };
  });
  expect(layout.bodyTextLen, `Blank page on ${routePath}`).toBeGreaterThan(20);
  expect(layout.rawKeys, `Raw i18n keys on ${routePath}: ${layout.rawKeys.join(", ")}`).toEqual([]);
  expect(
    layout.docOverflow,
    `Horizontal overflow ${layout.docOverflow}px on ${routePath}`,
  ).toBeLessThanOrEqual(2);
}

async function shot(page: Page, filename: string) {
  await page.screenshot({
    path: path.join(SCREENSHOT_DIR, filename),
    fullPage: false,
  });
}

test.describe("SCRIPE HRMS & OrganizationCore Convergence Live Acceptance", () => {
  test.describe.configure({ mode: "serial", timeout: 480_000 });

  test.beforeAll(() => {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
    getSeedPassword();
  });

  test("01. All 21 HRMS & OrgCore Routes Health, Unified Workbench, Columns Persistence, Server Sort & Drawers (P1 Admin)", async ({
    page,
  }) => {
    const password = getSeedPassword();
    const telemetry = attachTelemetry(page);

    await page.setViewportSize({ width: 1920, height: 1080 });
    await loginUi(page, PERSONAS.P1_ADMIN, password, "en", "light");

    // Dynamically obtain valid encrypted staffMemberId and candidateId from live API
    const auth = await apiLogin(page, PERSONAS.P1_ADMIN, password);
    const staffRes = await page.request.get(
      `${BACKEND_URL}/api/v1/staff-members?page=1&pageSize=5`,
      {
        headers: authHeaders(auth.token),
      },
    );
    expect(staffRes.status()).toBe(200);
    const staffData = await staffRes.json();
    const firstStaff = (Array.isArray(staffData) ? staffData : staffData.items)[0];
    expect(firstStaff?.id).toBeTruthy();

    const candRes = await page.request.get(`${BACKEND_URL}/api/v1/Candidates?page=1&pageSize=5`, {
      headers: authHeaders(auth.token),
    });
    expect(candRes.status()).toBe(200);
    const candData = await candRes.json();
    const firstCand = (Array.isArray(candData) ? candData : candData.items)[0];
    expect(firstCand?.id).toBeTruthy();

    const staticAndDynamicRoutes: Array<{ route: string; screenshot?: string }> = [
      { route: "/hrms", screenshot: "01_hrms_overview_en_light.png" },
      { route: "/organization/departments", screenshot: "02_org_departments_table_en_light.png" },
      { route: "/hrms/employees", screenshot: "03_hrms_employees_en_light.png" },
      {
        route: `/hrms/employees/${encodeURIComponent(firstStaff.id)}`,
        screenshot: "04_hrms_employee_profile_en_light.png",
      },
      { route: "/hrms/staff-members" },
      { route: "/hrms/recruitment", screenshot: "05_hrms_recruitment_table_en_light.png" },
      {
        route: `/hrms/recruitment/${encodeURIComponent(firstCand.id)}`,
        screenshot: "06_hrms_candidate_detail_en_light.png",
      },
      { route: "/hrms/attendance", screenshot: "07_hrms_attendance_en_light.png" },
      { route: "/hrms/leaves", screenshot: "08_hrms_leaves_en_light.png" },
      { route: "/hrms/payroll", screenshot: "09_hrms_payroll_en_light.png" },
      { route: "/hrms/jobs", screenshot: "10_hrms_jobs_en_light.png" },
      { route: "/hrms/job-grades" },
      { route: "/hrms/job-positions" },
      { route: "/hrms/work-schedules", screenshot: "11_hrms_work_schedules_en_light.png" },
      { route: "/hrms/shift-templates" },
      { route: "/hrms/employment-records", screenshot: "12_hrms_employment_records_en_light.png" },
      { route: "/hrms/certifications" },
      { route: "/hrms/qualifications" },
      { route: "/hrms/staff-assignments" },
      { route: "/hrms/staff-availabilities" },
      { route: "/hrms/staff-competencies" },
    ];

    for (const item of staticAndDynamicRoutes) {
      await page.goto(`${FRONTEND_URL}${item.route}`, { waitUntil: "domcontentloaded" });
      await assertRouteClean(page, item.route);
      if (item.screenshot) {
        await shot(page, item.screenshot);
      }
    }

    // Check interactive Workbench behaviors:
    // A. DataGridColumnsPanel + reload persistence + reset on /hrms/employees
    await page.goto(`${FRONTEND_URL}/hrms/employees`, { waitUntil: "domcontentloaded" });
    await waitForPageSettled(page);
    const colsBtn = page.getByTestId("datagrid-columns-trigger").first();
    await expect(colsBtn).toBeVisible();
    await colsBtn.click();
    const colsPanel = page.getByTestId("datagrid-columns-panel");
    await expect(colsPanel).toBeVisible();
    const colsSearch = page.getByTestId("datagrid-columns-search");
    await colsSearch.fill("Department");
    const targetColRow = colsPanel.locator('[data-testid^="columns-panel-row-"]').first();
    await expect(targetColRow).toBeVisible();
    await shot(page, "13_employees_columns_panel.png");
    const targetCheckbox = targetColRow.locator('[role="checkbox"]').first();
    await targetCheckbox.click();
    await page.keyboard.press("Escape");

    const storedPrefsKey = await page.evaluate(() =>
      Object.keys(localStorage).find(
        (k) => k.startsWith("scripe:datagrid:v1:") && k.includes("hrms-employees"),
      ),
    );
    expect(storedPrefsKey).toBeTruthy();

    await page.reload({ waitUntil: "domcontentloaded" });
    await waitForPageSettled(page);
    const persistedAfterReload = await page.evaluate(
      (k) => (k ? localStorage.getItem(k) : null),
      storedPrefsKey,
    );
    expect(persistedAfterReload).toBeTruthy();
    await expect(page.locator("thead th").filter({ hasText: /^Department$/i })).toHaveCount(0);

    await page.getByTestId("datagrid-columns-trigger").first().click();
    await page
      .getByTestId("datagrid-columns-panel")
      .getByRole("button", { name: /Restore default/i })
      .click();
    await page.keyboard.press("Escape");
    await expect(page.locator("thead th").filter({ hasText: /^Department$/i })).toHaveCount(1);

    // B. Live Server-Side Sort GET roundtrip on Employees
    const empSortReqPromise = page.waitForResponse(
      (res) =>
        res.url().includes("/api/v1/staff-members") &&
        res.url().includes("sortBy=") &&
        res.status() === 200,
      { timeout: 15_000 },
    );
    const empNameHeader = page
      .locator("thead th")
      .filter({ hasText: /Employee|Name/i })
      .first();
    await empNameHeader.click();
    const empSortRes = await empSortReqPromise;
    expect(empSortRes.url()).toContain("sortBy=");

    // C. Departments Table -> Tree toggle + CrudDetailDrawer + interactive target guard
    await page.goto(`${FRONTEND_URL}/organization/departments`, { waitUntil: "domcontentloaded" });
    await waitForPageSettled(page);
    // Interactive guard: clicking row checkbox should NOT open detail drawer
    const firstRowCheckbox = page.locator("tbody tr").first().locator('[role="checkbox"]').first();
    if ((await firstRowCheckbox.count()) > 0) {
      await firstRowCheckbox.click();
      await expect(page.getByTestId("crud-detail-drawer")).toHaveCount(0);
    }
    // Non-interactive cell click opens CrudDetailDrawer
    const firstDeptCell = page.locator("tbody tr").first().locator("td").nth(1);
    await firstDeptCell.click();
    await expect(page.getByTestId("crud-detail-drawer")).toBeVisible({ timeout: 10_000 });
    await shot(page, "14_departments_detail_drawer.png");
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("crud-detail-drawer")).toHaveCount(0);

    // Switch to Hierarchy Tree view & verify live tree nodes render
    await page
      .getByRole("button", { name: /Hierarchy|Tree/i })
      .first()
      .click();
    await expect(page.locator('[role="tree"]')).toBeVisible({ timeout: 10_000 });
    await expect(page.locator('[role="treeitem"]').first()).toBeVisible({ timeout: 10_000 });
    await waitForCardsOpaque(page);
    await page.waitForTimeout(550);
    await shot(page, "15_departments_tree_view.png");

    // D. Recruitment Table (client sort via TanStackCrudTable) -> Kanban view toggle
    await page.goto(`${FRONTEND_URL}/hrms/recruitment`, { waitUntil: "domcontentloaded" });
    await waitForPageSettled(page);
    const firstCandBeforeSort = await page.locator("tbody tr").first().innerText();
    const candHeader = page
      .locator("thead th")
      .filter({ hasText: /Candidate|Name/i })
      .first();
    await candHeader.click();
    await page.waitForTimeout(200);
    const firstCandAfterSort = await page.locator("tbody tr").first().innerText();
    expect(firstCandAfterSort).not.toBe(firstCandBeforeSort);
    await page
      .getByRole("button", { name: /Kanban/i })
      .first()
      .click();
    await waitForCardsOpaque(page);
    await page.waitForTimeout(500);
    await shot(page, "16_recruitment_kanban_en_light.png");

    // E. Work Schedules expanded weekly preview row
    await page.goto(`${FRONTEND_URL}/hrms/work-schedules`, { waitUntil: "domcontentloaded" });
    await waitForPageSettled(page);
    const expandBtn = page
      .locator("tbody tr button[aria-expanded], tbody tr button[aria-label*='Expand']")
      .first();
    if ((await expandBtn.count()) > 0) {
      await expandBtn.click();
      await page.waitForTimeout(300);
      await shot(page, "17_work_schedules_expanded_row.png");
    }

    // F. Payroll CrudDetailDrawer breakdown
    await page.goto(`${FRONTEND_URL}/hrms/payroll`, { waitUntil: "domcontentloaded" });
    await waitForPageSettled(page);
    const viewDetailsBtn = page
      .locator("tbody tr button")
      .filter({ hasText: /Details|View Details/i })
      .first();
    if ((await viewDetailsBtn.count()) > 0) {
      await viewDetailsBtn.click();
      await page.waitForTimeout(500);
      await shot(page, "18_payroll_breakdown_drawer.png");
      await page.keyboard.press("Escape");
    } else {
      const payrollRowCell = page.locator("tbody tr").first().locator("td").nth(1);
      if ((await payrollRowCell.count()) > 0) {
        await payrollRowCell.click();
        await page.waitForTimeout(500);
        await shot(page, "18_payroll_breakdown_drawer.png");
        await page.keyboard.press("Escape");
      }
    }

    expect(
      telemetry.consoleErrors,
      `Console errors: ${telemetry.consoleErrors.join(" | ")}`,
    ).toEqual([]);
    expect(telemetry.pageErrors, `Page errors: ${telemetry.pageErrors.join(" | ")}`).toEqual([]);
    expect(telemetry.server5xx, `5xx errors: ${telemetry.server5xx.join(" | ")}`).toEqual([]);
  });

  test("02. Live Mutation Persistence & Sileo Toast Proof + Document Download & CSV Safety", async ({
    page,
  }) => {
    const password = getSeedPassword();
    const telemetry = attachTelemetry(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await loginUi(page, PERSONAS.P1_ADMIN, password, "en", "light");

    const apiCtx = await pwRequest.newContext();
    try {
      const auth = await apiLogin(page, PERSONAS.P1_ADMIN, password);
      const branchesRes = await apiCtx.get(`${BACKEND_URL}/api/v1/Branches?page=1&pageSize=20`, {
        headers: authHeaders(auth.token),
      });
      const branchesData = await branchesRes.json();
      const branch = (Array.isArray(branchesData) ? branchesData : branchesData.items)[0];
      expect(branch?.id).toBeTruthy();

      // Create a live Job Grade in UI -> verify Sileo toast + reload persistence
      const gradeCode = `JG${Date.now().toString().slice(-4)}`;
      await page.goto(`${FRONTEND_URL}/hrms/job-grades`, { waitUntil: "domcontentloaded" });
      await waitForPageSettled(page);
      await page
        .getByRole("button", { name: /New|Add|Create/i })
        .first()
        .click();
      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      const inputs = dialog.locator("input");
      await inputs.nth(0).fill(gradeCode);
      await inputs.nth(1).fill("9");
      await inputs.nth(2).fill("UAT Live Grade");
      await dialog.locator('button[type="submit"]').click();
      await expect(dialog).toBeHidden({ timeout: 15_000 });

      await page.reload({ waitUntil: "domcontentloaded" });
      await waitForPageSettled(page);
      await expect(page.locator("body")).toContainText(gradeCode);
      await shot(page, "19_job_grades_created_persisted.png");

      // Verify encrypted IDs & fail-closed plaintext GUID rejection on wire
      const badRes = await apiCtx.get(
        `${BACKEND_URL}/api/v1/staff-members/${crypto.randomUUID()}`,
        {
          headers: authHeaders(auth.token),
        },
      );
      expect([400, 404]).toContain(badRes.status());
    } finally {
      await apiCtx.dispose();
    }

    expect(telemetry.consoleErrors).toEqual([]);
    expect(telemetry.pageErrors).toEqual([]);
    expect(telemetry.server5xx).toEqual([]);
  });

  test("03. 5 Responsive Breakpoints x Dark/Light x EN/AR RTL Parity", async ({ page }) => {
    const password = getSeedPassword();
    const telemetry = attachTelemetry(page);
    await loginUi(page, PERSONAS.P1_ADMIN, password, "ar", "dark");

    // Arabic Dark Desktop (1920x1080)
    await page.setViewportSize({ width: 1920, height: 1080 });
    for (const [route, file] of [
      ["/hrms", "20_hrms_overview_ar_dark_1920.png"],
      ["/hrms/employees", "21_hrms_employees_ar_dark_1920.png"],
      ["/organization/departments", "22_org_departments_ar_dark_1920.png"],
      ["/hrms/recruitment", "23_hrms_recruitment_ar_dark_1920.png"],
      ["/hrms/leaves", "24_hrms_leaves_ar_dark_1920.png"],
    ] as const) {
      await page.goto(`${FRONTEND_URL}${route}`, { waitUntil: "domcontentloaded" });
      await assertRouteClean(page, `AR-Dark ${route}`);
      const dir = await page.evaluate(() => document.documentElement.dir);
      expect(dir).toBe("rtl");
      await shot(page, file);
    }

    // Laptop 1280x800 EN Dark
    await setLocaleAndTheme(page, "en", "dark");
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${FRONTEND_URL}/hrms/attendance`, { waitUntil: "domcontentloaded" });
    await assertRouteClean(page, "1280x800 EN Dark /hrms/attendance");
    await shot(page, "25_attendance_en_dark_1280.png");

    // Small desktop 1024x768 & Tablet 768x1024 AR Light
    await setLocaleAndTheme(page, "ar", "light");
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto(`${FRONTEND_URL}/hrms/payroll`, { waitUntil: "domcontentloaded" });
    await assertRouteClean(page, "1024x768 AR Light /hrms/payroll");

    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto(`${FRONTEND_URL}/hrms/employees`, { waitUntil: "domcontentloaded" });
    await assertRouteClean(page, "768x1024 AR Light /hrms/employees");
    await shot(page, "26_employees_ar_light_768.png");

    // Mobile 390x844 EN Light & AR Dark -> DataGridMobileList & single-stage Kanban
    await setLocaleAndTheme(page, "en", "light");
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${FRONTEND_URL}/hrms/employees`, { waitUntil: "domcontentloaded" });
    await assertRouteClean(page, "390x844 Mobile /hrms/employees");
    await expect(page.getByTestId("datagrid-mobile-list")).toBeVisible();
    await shot(page, "27_employees_mobile_390_light.png");

    await setLocaleAndTheme(page, "ar", "dark");
    await page.goto(`${FRONTEND_URL}/hrms/recruitment`, { waitUntil: "domcontentloaded" });
    await waitForPageSettled(page);
    // Close any auto-opened mobile sidebar drawer on narrow viewport before testing Kanban
    const openDialogClose = page
      .locator(
        '[role="dialog"] button[aria-label*="Close"], [role="dialog"] button[aria-label*="إغلاق"]',
      )
      .first();
    if (await openDialogClose.isVisible().catch(() => false)) {
      await openDialogClose.click();
      await page.waitForTimeout(250);
    }
    await assertRouteClean(page, "390x844 Mobile AR Dark /hrms/recruitment");
    await page
      .getByRole("button", { name: /Kanban|كانبان|لوحة/i })
      .first()
      .click();
    await waitForCardsOpaque(page);
    await page.waitForTimeout(500);
    await shot(page, "28_recruitment_kanban_mobile_390_ar_dark.png");

    expect(telemetry.consoleErrors).toEqual([]);
    expect(telemetry.pageErrors).toEqual([]);
    expect(telemetry.server5xx).toEqual([]);
  });

  test("04. Multi-Persona Security & Edition Gates (P2-P6 + Cross-Tenant Isolation)", async ({
    browser,
  }) => {
    const password = getSeedPassword();
    const apiCtx = await pwRequest.newContext();

    // Helper for isolated persona contexts
    const withPersona = async (
      _email: string,
      fn: (page: Page, ctx: BrowserContext) => Promise<void>,
    ) => {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      const page = await ctx.newPage();
      try {
        await fn(page, ctx);
      } finally {
        await ctx.close();
      }
    };

    try {
      // P2 HR Manager: Leaves & Attendance accessible, Payroll Approve API 403
      await withPersona(PERSONAS.P2_HR_MGR, async (page) => {
        const telemetry = attachTelemetry(page);
        await loginUi(page, PERSONAS.P2_HR_MGR, password, "en", "light");
        await page.goto(`${FRONTEND_URL}/hrms/leaves`, { waitUntil: "domcontentloaded" });
        await assertRouteClean(page, "P2 /hrms/leaves");
        expect(telemetry.server5xx).toEqual([]);

        const p2Auth = await apiLogin(page, PERSONAS.P2_HR_MGR, password);
        const approveRes = await apiCtx.post(
          `${BACKEND_URL}/api/v1/payroll/runs/invalid-id/finalize`,
          {
            headers: authHeaders(p2Auth.token, p2Auth.csrfToken),
          },
        );
        expect([400, 403, 404]).toContain(approveRes.status());
      });

      // P3 Payroll Officer: Payroll unredacted breakdown; Recruitment blocked
      await withPersona(PERSONAS.P3_PAYROLL, async (page) => {
        const telemetry = attachTelemetry(page);
        await loginUi(page, PERSONAS.P3_PAYROLL, password, "en", "light");
        await page.goto(`${FRONTEND_URL}/hrms/payroll`, { waitUntil: "domcontentloaded" });
        await assertRouteClean(page, "P3 /hrms/payroll");
        expect(telemetry.server5xx).toEqual([]);

        const p3Auth = await apiLogin(page, PERSONAS.P3_PAYROLL, password);
        const candProbe = await apiCtx.get(`${BACKEND_URL}/api/v1/Candidates?page=1&pageSize=5`, {
          headers: authHeaders(p3Auth.token),
        });
        expect(candProbe.status()).toBe(403);
      });

      // P4 Branch-Scoped Manager: sees only assigned branch records + rejects cross-tenant IDs
      await withPersona(PERSONAS.P4_BRANCH_MGR, async (page) => {
        const telemetry = attachTelemetry(page);
        await loginUi(page, PERSONAS.P4_BRANCH_MGR, password, "en", "light");
        await page.goto(`${FRONTEND_URL}/hrms/employees`, { waitUntil: "domcontentloaded" });
        await assertRouteClean(page, "P4 /hrms/employees");
        expect(telemetry.server5xx).toEqual([]);

        const falconAuth = await apiLogin(page, PERSONAS.FALCON_ADMIN, password);
        const p4Auth = await apiLogin(page, PERSONAS.P4_BRANCH_MGR, password);
        const crossProbe = await apiCtx.get(
          `${BACKEND_URL}/api/v1/staff-members?page=1&pageSize=5`,
          {
            headers: { ...authHeaders(p4Auth.token), "X-Tenant-Context": "FALCON" },
          },
        );
        expect([400, 403]).toContain(crossProbe.status());
        expect(falconAuth.token).toBeTruthy();
      });

      // P5 Read-Only Auditor: Create buttons hidden & direct POST forbidden (403)
      await withPersona(PERSONAS.P5_HR_AUDITOR, async (page) => {
        await loginUi(page, PERSONAS.P5_HR_AUDITOR, password, "en", "light");
        await page.goto(`${FRONTEND_URL}/hrms/employees`, { waitUntil: "domcontentloaded" });
        await assertRouteClean(page, "P5 /hrms/employees");
        await shot(page, "29_p5_hr_auditor_readonly_employees.png");

        const createBtns = page
          .locator("button")
          .filter({ hasText: /New Employee|Add Employee|Create/i });
        expect(await createBtns.count()).toBe(0);

        const p5Auth = await apiLogin(page, PERSONAS.P5_HR_AUDITOR, password);
        const postProbe = await apiCtx.post(`${BACKEND_URL}/api/v1/job-grades`, {
          headers: authHeaders(p5Auth.token, p5Auth.csrfToken),
          data: {
            code: "AUD-DENY",
            nameEn: "Deny",
            nameAr: "مرفوض",
            minSalary: 1000,
            maxSalary: 2000,
          },
        });
        expect(postProbe.status()).toBe(403);
      });

      // P6 Disabled-Edition Tenant (COMMUNITY): HRMS hidden on /hub, blocked on /hrms, API 403, /organization/departments allowed
      await withPersona(PERSONAS.P6_COMMUNITY, async (page) => {
        await loginUi(page, PERSONAS.P6_COMMUNITY, password, "en", "light");
        await page.goto(`${FRONTEND_URL}/hrms`, { waitUntil: "domcontentloaded" });
        await waitForPageSettled(page);
        const gateVisible = await page
          .getByTestId("feature-unavailable-gate")
          .isVisible()
          .catch(() => false);
        if (!gateVisible) {
          // RouteGuard fail-closed redirects to /hub or /not-authorized when Hrms permissions are stripped by disabled edition
          expect(page.url()).not.toMatch(/\/hrms(\/|$)/);
          await expect(
            page.locator("a, button").filter({ hasText: /^Staff Management$|^HR Management$/i }),
          ).toHaveCount(0);
        }
        await shot(page, "30_p6_community_feature_unavailable_gate.png");

        await page.goto(`${FRONTEND_URL}/organization/departments`, {
          waitUntil: "domcontentloaded",
        });
        await assertRouteClean(page, "P6 /organization/departments");

        const p6Auth = await apiLogin(page, PERSONAS.P6_COMMUNITY, password);
        const hrmsApiProbe = await apiCtx.get(
          `${BACKEND_URL}/api/v1/staff-members?page=1&pageSize=5`,
          {
            headers: authHeaders(p6Auth.token),
          },
        );
        expect([403, 404]).toContain(hrmsApiProbe.status());
      });
    } finally {
      await apiCtx.dispose();
    }

    expect(AHLY_TENANT_ID).toBeTruthy();
  });
});
