import { test, expect, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const FRONTEND_URL = "http://localhost:3000";
const BACKEND_URL = "http://localhost:5035";
const TENANT_ID = "944caec0-f3fd-454c-878a-da833a3c7c6c";
const BRANCH_ID = "897396cb-fc93-4446-ad7b-dfdef3390460";
const DEPT_ID = "609d68e6-3935-49f4-b524-6e8f5f1ff8d3";

const PSQL_PATH = process.env.PSQL_PATH ?? "C:\\Program Files\\PostgreSQL\\18\\bin\\psql.exe";
const PG_HOST = process.env.PGHOST ?? "localhost";
const PG_USER = process.env.PGUSER ?? "postgres";
const PG_DATABASE = process.env.PGDATABASE ?? "SCRIPE_UAT";

const CLOSURE_SCREENSHOT_DIR =
  "D:\\Projects\\Scripe\\SCRIPE\\docs\\hrms\\final-quality-gate\\screenshots\\closure-gate";

const CL_EMP_EMAIL = "cl.integrity.emp1@scripe-dev.local";
const CL_EMP2_EMAIL = "cl.integrity.emp2@scripe-dev.local";
const CL_EMP_CODE_PREFIX = "EMP-CL-";
const CL_CAND_EMAIL = "cl.candidate@scripe-dev.local";
const CL_DEPT_CODE = "DEPT-CL-01";
const CL_PERIOD_NAME = "CL November 2026 Payroll";

function runPsql(sql: string): string {
  if (!process.env.PGPASSWORD || process.env.E2E_DB_HARD_CLEANUP !== "1") {
    return "";
  }
  return execFileSync(PSQL_PATH, ["-h", PG_HOST, "-U", PG_USER, "-d", PG_DATABASE, "-t", "-A"], {
    env: process.env,
    encoding: "utf8",
    input: sql,
  }).trim();
}

function cleanupClosureData(): void {
  const empFilter = `email IN ('${CL_EMP_EMAIL}', '${CL_EMP2_EMAIL}') OR employee_code LIKE '${CL_EMP_CODE_PREFIX}%' OR full_name LIKE 'CL %' OR first_name = 'CL_Cand'`;
  const sql = `
    DELETE FROM hrms.payroll_line_items
    WHERE tenant_id = '${TENANT_ID}'
      AND payroll_employee_result_id IN (
        SELECT id FROM hrms.payroll_employee_results
        WHERE tenant_id = '${TENANT_ID}'
          AND payroll_run_id IN (
            SELECT id FROM hrms.payroll_runs
            WHERE tenant_id = '${TENANT_ID}'
              AND payroll_period_id IN (
                SELECT id FROM hrms.payroll_periods WHERE tenant_id = '${TENANT_ID}' AND name LIKE 'CL %'
              )
          )
      );

    DELETE FROM hrms.payroll_employee_results
    WHERE tenant_id = '${TENANT_ID}'
      AND payroll_run_id IN (
        SELECT id FROM hrms.payroll_runs
        WHERE tenant_id = '${TENANT_ID}'
          AND payroll_period_id IN (
            SELECT id FROM hrms.payroll_periods WHERE tenant_id = '${TENANT_ID}' AND name LIKE 'CL %'
          )
      );

    DELETE FROM hrms.payroll_runs
    WHERE tenant_id = '${TENANT_ID}'
      AND payroll_period_id IN (
        SELECT id FROM hrms.payroll_periods WHERE tenant_id = '${TENANT_ID}' AND name LIKE 'CL %'
      );

    DELETE FROM hrms.payroll_periods
    WHERE tenant_id = '${TENANT_ID}' AND name LIKE 'CL %';

    DELETE FROM hrms.attendance_record_corrections
    WHERE tenant_id = '${TENANT_ID}'
      AND attendance_record_id IN (
        SELECT id FROM hrms.attendance_records
        WHERE tenant_id = '${TENANT_ID}'
          AND staff_member_id IN (SELECT id FROM hrms.staff_members WHERE tenant_id = '${TENANT_ID}' AND (${empFilter}))
      );

    DELETE FROM hrms.attendance_records
    WHERE tenant_id = '${TENANT_ID}'
      AND staff_member_id IN (SELECT id FROM hrms.staff_members WHERE tenant_id = '${TENANT_ID}' AND (${empFilter}));

    DELETE FROM hrms.leave_balance_movements
    WHERE (tenant_id = '${TENANT_ID}' OR tenant_id IS NULL)
      AND staff_member_id IN (SELECT id FROM hrms.staff_members WHERE tenant_id = '${TENANT_ID}' AND (${empFilter}));

    DELETE FROM hrms.leave_requests
    WHERE tenant_id = '${TENANT_ID}'
      AND staff_member_id IN (SELECT id FROM hrms.staff_members WHERE tenant_id = '${TENANT_ID}' AND (${empFilter}));

    DELETE FROM hrms.leave_balances
    WHERE (tenant_id = '${TENANT_ID}' OR tenant_id IS NULL)
      AND staff_member_id IN (SELECT id FROM hrms.staff_members WHERE tenant_id = '${TENANT_ID}' AND (${empFilter}));

    DELETE FROM hrms.compensation_components
    WHERE tenant_id = '${TENANT_ID}'
      AND staff_member_id IN (SELECT id FROM hrms.staff_members WHERE tenant_id = '${TENANT_ID}' AND (${empFilter}));

    DELETE FROM hrms.compensation_records
    WHERE tenant_id = '${TENANT_ID}'
      AND staff_member_id IN (SELECT id FROM hrms.staff_members WHERE tenant_id = '${TENANT_ID}' AND (${empFilter}));

    DELETE FROM hrms.staff_personal_records
    WHERE tenant_id = '${TENANT_ID}'
      AND staff_member_id IN (SELECT id FROM hrms.staff_members WHERE tenant_id = '${TENANT_ID}' AND (${empFilter}));

    DELETE FROM hrms.employment_lifecycle_changes
    WHERE tenant_id = '${TENANT_ID}'
      AND staff_member_id IN (SELECT id FROM hrms.staff_members WHERE tenant_id = '${TENANT_ID}' AND (${empFilter}));

    DELETE FROM hrms.candidate_interviews
    WHERE tenant_id = '${TENANT_ID}'
      AND candidate_id IN (SELECT id FROM hrms.candidates WHERE tenant_id = '${TENANT_ID}' AND email = '${CL_CAND_EMAIL}');

    DELETE FROM hrms.candidate_activities
    WHERE tenant_id = '${TENANT_ID}'
      AND candidate_id IN (SELECT id FROM hrms.candidates WHERE tenant_id = '${TENANT_ID}' AND email = '${CL_CAND_EMAIL}');

    DELETE FROM hrms.candidates
    WHERE tenant_id = '${TENANT_ID}' AND email = '${CL_CAND_EMAIL}';

    DELETE FROM hrms.staff_members
    WHERE tenant_id = '${TENANT_ID}' AND (${empFilter});

    DELETE FROM organizationcore.departments
    WHERE tenant_id = '${TENANT_ID}' AND code = '${CL_DEPT_CODE}';
  `;
  runPsql(sql);
}

interface AuthSession {
  token: string;
  csrfToken: string;
}

async function loginApi(page: Page, email: string, password: string): Promise<AuthSession> {
  const loginRes = await page.request.post(`${BACKEND_URL}/api/v1/auth/admin/login`, {
    headers: {
      "Content-Type": "application/json",
      "X-Request-Timestamp": Date.now().toString(),
      "X-Request-Nonce": crypto.randomUUID(),
    },
    data: { identifier: email, password },
  });
  expect(loginRes.status(), `API login failed for ${email}`).toBe(200);
  const json = await loginRes.json();
  const token: string = json.accessToken ?? json.token;
  const meRes = await page.request.get(`${BACKEND_URL}/api/v1/Admins/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  expect(meRes.status()).toBe(200);
  const csrfToken = meRes.headers()["x-csrf-token"] ?? loginRes.headers()["x-csrf-token"] ?? "";
  return { token, csrfToken };
}

function authHeaders(token: string, csrfToken?: string): Record<string, string> {
  return {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
    "X-Request-Timestamp": Date.now().toString(),
    "X-Request-Nonce": crypto.randomUUID(),
    ...(csrfToken ? { "X-CSRF-Token": csrfToken } : {}),
  };
}

function assertNoRawTranslationKeys(text: string, contextLabel: string): void {
  const matches = text.match(
    /\b(?:hrms|organizationCore|staffMember|payroll|leaves|attendance|recruitment)\.[a-zA-Z0-9_]+\.[a-zA-Z0-9_.]+\b/g,
  );
  const realRawKeys = (matches ?? []).filter(
    (m) =>
      !m.endsWith(".eg") &&
      !m.endsWith(".com") &&
      !m.endsWith(".local") &&
      !m.includes("scripe-dev") &&
      !m.includes("example"),
  );
  expect(
    realRawKeys,
    `Raw translation keys leaked in ${contextLabel}: ${realRawKeys.join(", ")}`,
  ).toEqual([]);
}

async function loginUi(
  page: Page,
  email: string,
  password: string,
  lang: "en" | "ar",
  theme: "light" | "dark",
): Promise<void> {
  await page.context().clearCookies();
  await page.goto(`${FRONTEND_URL}/login`);
  await page.waitForLoadState("domcontentloaded");
  await page.evaluate(
    ({ targetLang, targetTheme }) => {
      localStorage.clear();
      sessionStorage.clear();
      localStorage.setItem("scr_lang", targetLang);
      localStorage.setItem("scr_pref_lang", targetLang);
      localStorage.setItem("theme", targetTheme);
      localStorage.setItem("scr_theme", targetTheme);
      document.cookie = `scr_lang=${targetLang}; path=/; max-age=31536000; samesite=lax`;
    },
    { targetLang: lang, targetTheme: theme },
  );
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.locator("#identifier").fill(email);
  await page.locator("#password").fill(password);
  await page.locator("form button[type='submit']").first().click();
  await page.waitForURL((u) => !u.pathname.includes("/login"), { timeout: 30_000 });
  await page.waitForLoadState("networkidle");
}

async function gotoSettled(page: Page, route: string): Promise<void> {
  await page.goto(`${FRONTEND_URL}${route}`);
  await page.waitForLoadState("networkidle");
  await page.waitForFunction(
    () => {
      const text = document.body.innerText || "";
      const loading =
        text.includes("نحن نقوم بتجهيز كل شيء") || text.includes("getting everything ready");
      const main = document.querySelector("#nexus-content");
      return !loading && Boolean(main && main.textContent && main.textContent.trim().length > 20);
    },
    null,
    { timeout: 25_000 },
  );
  await page.waitForTimeout(300);
}

async function assertDialogLayoutAndCapture(
  page: Page,
  shotName: string,
  label: string,
  lang: "en" | "ar",
): Promise<void> {
  const dialog = page.locator('[role="dialog"]').last();
  await expect(dialog, `Dialog missing on ${label}`).toBeVisible({ timeout: 10_000 });
  await page.waitForTimeout(450);

  const metrics = await page.evaluate(() => {
    const dlg = Array.from(document.querySelectorAll('[role="dialog"]')).pop() as
      | HTMLElement
      | undefined;
    const rect = dlg?.getBoundingClientRect();
    const docOverflow = document.documentElement.scrollWidth > window.innerWidth + 2;
    const dlgOverflow = dlg ? dlg.scrollWidth > dlg.clientWidth + 4 : false;
    const buttons = dlg ? Array.from(dlg.querySelectorAll("button")) : [];
    const lastBtn = buttons[buttons.length - 1];
    const lastBtnRect = lastBtn?.getBoundingClientRect();
    return {
      vw: window.innerWidth,
      vh: window.innerHeight,
      docOverflow,
      dlgOverflow,
      dlgWidth: rect?.width ?? 0,
      dlgLeft: rect?.left ?? 0,
      dlgRight: rect?.right ?? 0,
      dlgHeight: rect?.height ?? 0,
      dlgOpacity: dlg ? getComputedStyle(dlg).opacity : "1",
      hasFooterButtons: buttons.length > 0,
      lastBtnInViewportWidth: lastBtnRect
        ? lastBtnRect.left >= -2 && lastBtnRect.right <= window.innerWidth + 2
        : true,
      dlgText: dlg?.innerText ?? "",
    };
  });

  expect(metrics.docOverflow, `Horizontal overflow at ${metrics.vw}px on ${label}`).toBe(false);
  expect(metrics.dlgWidth, `Dialog exceeds viewport width on ${label}`).toBeLessThanOrEqual(
    metrics.vw + 2,
  );
  expect(metrics.dlgLeft, `Dialog clipped on left edge on ${label}`).toBeGreaterThanOrEqual(-2);
  expect(metrics.dlgRight, `Dialog clipped on right edge on ${label}`).toBeLessThanOrEqual(
    metrics.vw + 2,
  );
  expect(metrics.hasFooterButtons, `No buttons visible inside dialog on ${label}`).toBe(true);
  expect(metrics.lastBtnInViewportWidth, `Dialog button clipped horizontally on ${label}`).toBe(
    true,
  );
  expect(Number(metrics.dlgOpacity), `Dialog opacity < 0.99 on ${label}`).toBeGreaterThanOrEqual(
    0.99,
  );
  assertNoRawTranslationKeys(metrics.dlgText, `${label} (${lang})`);

  await page.screenshot({ path: path.join(CLOSURE_SCREENSHOT_DIR, shotName), fullPage: false });
}

test.describe("SCRIPE HRMS — Final 3 Quality Closure Gates", () => {
  test.describe.configure({ mode: "serial", timeout: 420_000 });

  test.beforeAll(() => {
    fs.mkdirSync(CLOSURE_SCREENSHOT_DIR, { recursive: true });
    cleanupClosureData();
  });

  test.afterAll(() => {
    cleanupClosureData();
  });

  test("Closure Gate 1: Employee Update Partial Safety, RowVersion 409 Concurrency, Masked PII Preservation & PostgreSQL Verification", async ({
    page,
  }) => {
    const auth = await loginApi(page, "ahly.admin@scripe-dev.local", "P@ssw0rd");

    // Resolve encrypted Branch & Dept IDs dynamically from API
    const branchesRes = await page.request.get(
      `${BACKEND_URL}/api/v1/Branches?page=1&pageSize=100`,
      {
        headers: authHeaders(auth.token),
      },
    );
    expect(branchesRes.status()).toBe(200);
    const branchEncId = (await branchesRes.json()).items.find(
      (b: { name?: string }) => b.name === "Gezira Main Campus",
    ).id;

    const deptsRes = await page.request.get(
      `${BACKEND_URL}/api/v1/Departments?page=1&pageSize=100`,
      {
        headers: authHeaders(auth.token),
      },
    );
    expect(deptsRes.status()).toBe(200);
    const deptEncId = (await deptsRes.json()).items.find(
      (d: { code?: string; name?: string }) =>
        d.code === "DEPT-FTEA" || String(d.name).includes("First Team"),
    ).id;

    // 1. Create synthetic employee with all core fields
    const createRes = await page.request.post(`${BACKEND_URL}/api/v1/staff-members`, {
      headers: authHeaders(auth.token, auth.csrfToken),
      data: {
        fullName: "CL Integrity Employee",
        email: CL_EMP_EMAIL,
        phone: "+201012345678",
        jobTitle: "Lead Analyst",
        hireDate: "2025-05-01T00:00:00Z",
        homeBranchId: branchEncId,
        primaryDepartmentId: deptEncId,
        isActive: true,
      },
    });
    expect([200, 201]).toContain(createRes.status());
    const empEncId: string = (await createRes.json()).id;

    const getRes1 = await page.request.get(`${BACKEND_URL}/api/v1/staff-members/${empEncId}`, {
      headers: authHeaders(auth.token),
    });
    expect(getRes1.status()).toBe(200);
    const empBefore = await getRes1.json();
    expect(empBefore.rowVersion).toBeTruthy();

    // 2. Partial PUT updating ONLY Phone (omitting branch, dept, email, jobTitle, fullName)
    const partialPutRes = await page.request.put(
      `${BACKEND_URL}/api/v1/staff-members/${empEncId}`,
      {
        headers: authHeaders(auth.token, auth.csrfToken),
        data: {
          phone: "+201122334455",
          rowVersion: empBefore.rowVersion,
        },
      },
    );
    expect([200, 204]).toContain(partialPutRes.status());

    // Verify PostgreSQL retained ALL unrelated fields cleanly!
    const pgRowAfterPartial = runPsql(
      `SELECT coalesce(full_name,'') || '|' || coalesce(email,'') || '|' || coalesce(phone,'') || '|' || coalesce(job_title,'') || '|' || coalesce(home_branch_id::text,'') || '|' || coalesce(primary_department_id::text,'') FROM hrms.staff_members WHERE tenant_id='${TENANT_ID}' AND email='${CL_EMP_EMAIL}';`,
    );
    expect(pgRowAfterPartial).toBe(
      `CL Integrity Employee|${CL_EMP_EMAIL}|+201122334455|Lead Analyst|${BRANCH_ID}|${DEPT_ID}`,
    );

    // 3. Stale RowVersion optimistic concurrency check -> MUST return 409 Conflict!
    const stalePutRes = await page.request.put(`${BACKEND_URL}/api/v1/staff-members/${empEncId}`, {
      headers: authHeaders(auth.token, auth.csrfToken),
      data: {
        phone: "+201599887766",
        rowVersion: empBefore.rowVersion, // stale!
      },
    });
    expect(stalePutRes.status()).toBe(409);

    const pgPhoneAfterStale = runPsql(
      `SELECT phone FROM hrms.staff_members WHERE tenant_id='${TENANT_ID}' AND email='${CL_EMP_EMAIL}';`,
    );
    expect(pgPhoneAfterStale).toBe("+201122334455");

    // 4. Intentional clearing of Email via explicit { "email": null } while preserving dept/branch/phone
    const clearEmailRes = await page.request.put(
      `${BACKEND_URL}/api/v1/staff-members/${empEncId}`,
      {
        headers: authHeaders(auth.token, auth.csrfToken),
        data: { email: null },
      },
    );
    expect([200, 204]).toContain(clearEmailRes.status());
    const pgAfterEmailClear = runPsql(
      `SELECT coalesce(email,'NULL') || '|' || coalesce(phone,'') || '|' || coalesce(primary_department_id::text,'') FROM hrms.staff_members WHERE tenant_id='${TENANT_ID}' AND full_name='CL Integrity Employee';`,
    );
    expect(pgAfterEmailClear).toBe(`NULL|+201122334455|${DEPT_ID}`);

    // Restore email cleanly
    const restoreEmailRes = await page.request.put(
      `${BACKEND_URL}/api/v1/staff-members/${empEncId}`,
      {
        headers: authHeaders(auth.token, auth.csrfToken),
        data: { email: CL_EMP_EMAIL },
      },
    );
    expect([200, 204]).toContain(restoreEmailRes.status());

    // 5. Egyptian National ID + Masked PII Persistence Proof
    const persCreateRes = await page.request.put(
      `${BACKEND_URL}/api/v1/staff-personal-records/staff/${empEncId}`,
      {
        headers: authHeaders(auth.token, auth.csrfToken),
        data: {
          dateOfBirth: "1992-05-15T00:00:00Z",
          gender: "Female",
          nationality: "Egyptian",
          maritalStatus: "Married",
          militaryStatus: "NotApplicable",
          nationalId: "29205150101234",
          socialInsuranceNumber: "123456789",
          taxId: "987654321",
          emergencyContactName: "Initial Emergency Contact",
          emergencyContactRelationship: "Spouse",
          emergencyContactPhone: "+201055566677",
          dependentsCount: 1,
          bankName: "NBE",
          bankAccountNumber: "1234567890123456",
          iban: "EG120000000012345678901234",
          swiftCode: "NBEGEGCX",
          medicalFitnessStatus: "Fit",
          notes: "Baseline Personal Record",
        },
      },
    );
    expect(persCreateRes.status()).toBe(200);

    // Simulate masked-echo round-trip (as seen by operators without sensitive unmasked view)
    const maskedEchoUpdateRes = await page.request.put(
      `${BACKEND_URL}/api/v1/staff-personal-records/staff/${empEncId}`,
      {
        headers: authHeaders(auth.token, auth.csrfToken),
        data: {
          dateOfBirth: "1992-05-15T00:00:00Z",
          gender: "Female",
          nationality: "Egyptian",
          maritalStatus: "Married",
          militaryStatus: "NotApplicable",
          nationalId: "**********1234",
          socialInsuranceNumber: "******789",
          taxId: "******321",
          emergencyContactName: "Updated Emergency Contact",
          emergencyContactRelationship: "Spouse",
          emergencyContactPhone: "+201055566677",
          dependentsCount: 2,
          bankName: "CIB",
          bankAccountNumber: "************3456",
          iban: "EG12******************1234",
          swiftCode: "CIBEEGCX",
          medicalFitnessStatus: "Fit",
          notes: "Edited notes safely with masked echo",
        },
      },
    );
    expect(maskedEchoUpdateRes.status()).toBe(200);

    // Forged asterisk mismatch MUST fail closed (400/422)!
    const forgedMaskRes = await page.request.put(
      `${BACKEND_URL}/api/v1/staff-personal-records/staff/${empEncId}`,
      {
        headers: authHeaders(auth.token, auth.csrfToken),
        data: {
          nationality: "Egyptian",
          nationalId: "**********9999",
          dependentsCount: 0,
        },
      },
    );
    expect([400, 422]).toContain(forgedMaskRes.status());

    // Assert RAW PostgreSQL row STILL holds exact unmasked NID, SIN, Tax, BankAcct, IBAN!
    const pgPersonalRow = runPsql(
      `SELECT pr.national_id || '|' || pr.social_insurance_number || '|' || pr.tax_id || '|' || pr.bank_account_number || '|' || pr.iban || '|' || pr.emergency_contact_name || '|' || pr.notes FROM hrms.staff_personal_records pr JOIN hrms.staff_members s ON s.id = pr.staff_member_id WHERE s.tenant_id='${TENANT_ID}' AND s.email='${CL_EMP_EMAIL}';`,
    );
    expect(pgPersonalRow).toBe(
      "29205150101234|123456789|987654321|1234567890123456|EG120000000012345678901234|Updated Emergency Contact|Edited notes safely with masked echo",
    );
  });

  test("Closure Gate 3A: Live API & PostgreSQL Payroll Financial Integrity (Mid-Period Revision, One-Time Isolation, Payslip Reconciliation & Finalization)", async ({
    page,
  }) => {
    const auth = await loginApi(page, "ahly.admin@scripe-dev.local", "P@ssw0rd");

    // Get existing employee created in Gate 1
    const empListRes = await page.request.get(
      `${BACKEND_URL}/api/v1/staff-members?search=${encodeURIComponent(CL_EMP_EMAIL)}`,
      {
        headers: authHeaders(auth.token),
      },
    );
    const empEncId = (await empListRes.json()).items[0].id;

    // 1. Mid-period salary revision in Nov 2026 (30 days):
    //    Nov 1..15 (15 days) @ 15,000 = 7,500.00
    //    Nov 16..30 (15 days) @ 22,500 = 11,250.00 -> Total BaseEarnings = 18,750.00
    const r1 = await page.request.post(`${BACKEND_URL}/api/v1/compensation`, {
      headers: authHeaders(auth.token, auth.csrfToken),
      data: {
        staffMemberId: empEncId,
        wageBasis: "Monthly",
        baseRate: 15000,
        currency: "EGP",
        effectiveFrom: "2026-11-01",
        effectiveTo: "2026-11-15",
        changeReason: "CL Revision Segment 1",
      },
    });
    expect([200, 201]).toContain(r1.status());

    const r2 = await page.request.post(`${BACKEND_URL}/api/v1/compensation`, {
      headers: authHeaders(auth.token, auth.csrfToken),
      data: {
        staffMemberId: empEncId,
        wageBasis: "Monthly",
        baseRate: 22500,
        currency: "EGP",
        effectiveFrom: "2026-11-16",
        effectiveTo: "2026-12-31",
        changeReason: "CL Revision Segment 2",
      },
    });
    expect([200, 201]).toContain(r2.status());

    // 2. Prior-period OneTime bonus (Oct 2026, effectiveTo: null) MUST NOT leak into Nov!
    const oldOneTime = await page.request.post(`${BACKEND_URL}/api/v1/compensation-components`, {
      headers: authHeaders(auth.token, auth.csrfToken),
      data: {
        staffMemberId: empEncId,
        category: "Bonus",
        frequency: "OneTime",
        title: "Oct One-Time Bonus (Must Not Leak)",
        amount: 3000,
        isTaxable: false,
        isSubjectToSocialInsurance: false,
        effectiveFrom: "2026-10-15",
        effectiveTo: null,
      },
    });
    expect([200, 201]).toContain(oldOneTime.status());

    // 3. Nov Recurring Allowance (1,000) + Nov OneTime Bonus (2,000) + Nov Deduction (500)
    for (const c of [
      {
        category: "Allowance",
        frequency: "MonthlyRecurring",
        title: "CL Housing Allowance",
        amount: 1000,
        isTaxable: true,
        isSubjectToSocialInsurance: false,
        effectiveTo: "2026-11-30",
      },
      {
        category: "Bonus",
        frequency: "OneTime",
        title: "CL Nov Spot Bonus",
        amount: 2000,
        isTaxable: true,
        isSubjectToSocialInsurance: false,
        effectiveTo: "2026-11-30",
      },
      {
        category: "Deduction",
        frequency: "OneTime",
        title: "CL Admin Deduction",
        amount: 500,
        isTaxable: false,
        isSubjectToSocialInsurance: false,
        effectiveTo: "2026-11-30",
      },
    ]) {
      const cr = await page.request.post(`${BACKEND_URL}/api/v1/compensation-components`, {
        headers: authHeaders(auth.token, auth.csrfToken),
        data: { staffMemberId: empEncId, currency: "EGP", effectiveFrom: "2026-11-01", ...c },
      });
      expect([200, 201]).toContain(cr.status());
    }

    // 4. Create Nov 2026 Payroll Period + Generate Draft Run
    const pRes = await page.request.post(`${BACKEND_URL}/api/v1/payroll-periods`, {
      headers: authHeaders(auth.token, auth.csrfToken),
      data: {
        year: 2026,
        month: 11,
        name: CL_PERIOD_NAME,
        startDate: "2026-11-01",
        endDate: "2026-11-30",
      },
    });
    expect([200, 201]).toContain(pRes.status());
    const periodEncId = (await pRes.json()).id;

    const runRes = await page.request.post(`${BACKEND_URL}/api/v1/payroll-runs`, {
      headers: authHeaders(auth.token, auth.csrfToken),
      data: { payrollPeriodId: periodEncId, notes: "CL Financial Gate" },
    });
    expect([200, 201]).toContain(runRes.status());
    const runId = (await runRes.json()).id;

    const detailRes = await page.request.get(`${BACKEND_URL}/api/v1/payroll-runs/${runId}`, {
      headers: authHeaders(auth.token),
    });
    expect(detailRes.status()).toBe(200);
    const detail = await detailRes.json();
    const clSummary = detail.employees.find(
      (e: { staffMemberId?: string }) => e.staffMemberId === empEncId,
    );
    expect(clSummary).toBeTruthy();

    // BaseEarnings = 18,750.00; Recurring = 1,000.00; OneOff = 2,000.00; Gross = 21,750.00
    expect(clSummary.baseEarnings).toBe(18750);
    expect(clSummary.recurringAllowances).toBe(1000);
    expect(clSummary.oneOffEarnings).toBe(2000);
    expect(clSummary.recordedDeductions).toBe(500);
    expect(clSummary.grossEarnings).toBe(21750);
    // Review reason must ONLY be DeductionCandidate (NOT overlapping comp record!)
    expect(String(clSummary.reviewReason ?? "")).not.toContain("overlap");

    // 5. Payslip reconciliation + unauthorized pitch_mgr refusal (403)
    const payslipRes = await page.request.get(
      `${BACKEND_URL}/api/v1/payroll-runs/${runId}/employees/${clSummary.id}/payslip`,
      {
        headers: authHeaders(auth.token),
      },
    );
    expect(payslipRes.status()).toBe(200);
    const payslip = await payslipRes.json();
    expect(payslip.grossEarnings).toBe(clSummary.grossEarnings);
    expect(payslip.netPayable).toBe(clSummary.netPayable);
    expect(payslip.authorizedDeductions).toBe(500);

    const pitchAuth = await loginApi(page, "ahly.pitch_mgr@scripe-dev.local", "P@ssw0rd");
    const forbiddenPayslip = await page.request.get(
      `${BACKEND_URL}/api/v1/payroll-runs/${runId}/employees/${clSummary.id}/payslip`,
      { headers: authHeaders(pitchAuth.token) },
    );
    expect(forbiddenPayslip.status()).toBe(403);

    // 6. Repeated recalculation idempotency -> Finalize -> Recalc rejected (409) -> Payment ref persisted
    const recalcRes = await page.request.post(
      `${BACKEND_URL}/api/v1/payroll-runs/${runId}/recalculate`,
      {
        headers: authHeaders(auth.token, auth.csrfToken),
        data: { notes: "Idempotent check" },
      },
    );
    expect(recalcRes.status()).toBe(200);
    expect((await recalcRes.json()).totalNetPayable).toBe(detail.totalNetPayable);

    const finRes = await page.request.post(`${BACKEND_URL}/api/v1/payroll-runs/${runId}/finalize`, {
      headers: authHeaders(auth.token, auth.csrfToken),
      data: { forceOverrideReviewAlerts: true, notes: "CL Finalized" },
    });
    expect(finRes.status()).toBe(200);

    const recalcAfterFin = await page.request.post(
      `${BACKEND_URL}/api/v1/payroll-runs/${runId}/recalculate`,
      {
        headers: authHeaders(auth.token, auth.csrfToken),
        data: {},
      },
    );
    expect([400, 409]).toContain(recalcAfterFin.status());

    const payRefRes = await page.request.post(
      `${BACKEND_URL}/api/v1/payroll-runs/${runId}/payment-reference`,
      {
        headers: authHeaders(auth.token, auth.csrfToken),
        data: { referenceNumber: "CLOSURE-BANK-2026-11", paymentMethod: "BankTransfer" },
      },
    );
    expect(payRefRes.status()).toBe(200);

    const reloadedRun = await (
      await page.request.get(`${BACKEND_URL}/api/v1/payroll-runs/${runId}`, {
        headers: authHeaders(auth.token),
      })
    ).json();
    expect(reloadedRun.status).toBe("Finalized");
    expect(reloadedRun.finalizedAtUtc).toBeTruthy();
    expect(reloadedRun.paymentReference).toBe("CLOSURE-BANK-2026-11");
  });

  test("Closure Gate 2: Critical Forms & Dialogs across Mobile (320/360/390), Tablet (768/1024), Desktop (1280/1440/1920) & EN/AR Light/Dark", async ({
    page,
  }) => {
    // Allow rate limit window cool-down cleanly
    await page.waitForTimeout(45_000);

    const auth = await loginApi(page, "ahly.admin@scripe-dev.local", "P@ssw0rd");

    // Seed a synthetic candidate for Candidate Profile & Interview dialogs check
    const candRes = await page.request.post(`${BACKEND_URL}/api/v1/candidates`, {
      headers: authHeaders(auth.token, auth.csrfToken),
      data: {
        fullName: "CL_Cand Test Candidate",
        email: CL_CAND_EMAIL,
        phone: "+201022334455",
        source: "Direct",
      },
    });
    expect([200, 201]).toContain(candRes.status());
    const candId = (await candRes.json()).id;

    // Locate Gate 1 employee
    const empListRes = await page.request.get(
      `${BACKEND_URL}/api/v1/staff-members?search=${encodeURIComponent(CL_EMP_EMAIL)}`,
      {
        headers: authHeaders(auth.token),
      },
    );
    const empId = (await empListRes.json()).items[0].id;

    // ── Mode 1: EN + Light + Mobile 360px & Desktop 1440px dialogs ──
    await loginUi(page, "ahly.admin@scripe-dev.local", "P@ssw0rd", "en", "light");

    // 1. Departments Create Dialog at 360px Mobile (EN Light)
    await page.setViewportSize({ width: 360, height: 740 });
    await gotoSettled(page, "/organization/departments");
    await page.locator("#nexus-content button").first().click();
    await assertDialogLayoutAndCapture(
      page,
      "01-dept-create-en-light-360.png",
      "Dept Create Modal",
      "en",
    );
    await page.keyboard.press("Escape");

    // 2. Recruitment Candidate Create Dialog at 390px Mobile (EN Dark)
    await page.evaluate(() => {
      localStorage.setItem("theme", "dark");
      localStorage.setItem("scr_theme", "dark");
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await gotoSettled(page, "/hrms/recruitment");
    await page.locator("#nexus-content button").first().click();
    await assertDialogLayoutAndCapture(
      page,
      "02-candidate-create-en-dark-390.png",
      "Candidate Create Modal",
      "en",
    );
    await page.keyboard.press("Escape");

    // 3. Employee Quick Add Modal at 320px Narrow Mobile (EN Dark)
    await page.setViewportSize({ width: 320, height: 640 });
    await gotoSettled(page, "/hrms/employees");
    await page.locator("#nexus-content button").first().click();
    await assertDialogLayoutAndCapture(
      page,
      "03-emp-quick-add-en-dark-320.png",
      "Employee Quick Add Modal",
      "en",
    );
    await expect(page.getByRole("dialog").getByPlaceholder("+20 100 000 0000")).toBeVisible();
    await page.keyboard.press("Escape");

    // ── Switch to Arabic RTL (Light + Dark) ──
    await page.evaluate(() => {
      localStorage.setItem("scr_lang", "ar");
      localStorage.setItem("scr_pref_lang", "ar");
      localStorage.setItem("theme", "dark");
      localStorage.setItem("scr_theme", "dark");
      document.cookie = "scr_lang=ar; path=/; max-age=31536000; samesite=lax";
    });

    // 4. Employee Profile + Edit Personal Modal (AR Dark Mobile 360px) -> verify #pers-nid dir="ltr" & Arabic labels!
    await page.setViewportSize({ width: 360, height: 740 });
    await gotoSettled(page, `/hrms/employees/${empId}`);
    await expect.poll(() => page.evaluate(() => document.documentElement.dir)).toBe("rtl");
    await page.locator("#tab-personal").click();
    await expect(page.locator("#panel-personal")).toBeVisible();
    await page.locator("#panel-personal button").first().click();
    await assertDialogLayoutAndCapture(
      page,
      "04-personal-details-ar-dark-360.png",
      "Personal Details Edit Modal",
      "ar",
    );
    await expect(page.locator("#pers-nid")).toHaveAttribute("dir", "ltr");
    await page.keyboard.press("Escape");

    // 4b. Contracts Tab + New Contract Modal (AR Dark Mobile 390px)
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator("#tab-contracts").click();
    await expect(page.locator("#panel-contracts")).toBeVisible();
    await page.locator("#panel-contracts button").first().click();
    await assertDialogLayoutAndCapture(
      page,
      "04b-contracts-ar-dark-390.png",
      "New Contract Modal",
      "ar",
    );
    await page.keyboard.press("Escape");

    // 4c. Compensation Tab + Register Rate Modal (AR Dark Tablet 768px)
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.locator("#tab-compensation").click();
    await expect(page.locator("#panel-compensation")).toBeVisible();
    const registerRateBtn = page.locator("#panel-compensation button").nth(1);
    await expect(registerRateBtn).toBeVisible({ timeout: 10_000 });
    await registerRateBtn.click();
    await assertDialogLayoutAndCapture(
      page,
      "04c-compensation-ar-dark-768.png",
      "Compensation Rate Modal",
      "ar",
    );
    await page.keyboard.press("Escape");

    // 5. Employee Profile Edit Profile Dialog (AR Light Tablet 768px)
    await page.evaluate(() => {
      localStorage.setItem("theme", "light");
      localStorage.setItem("scr_theme", "light");
    });
    await page.setViewportSize({ width: 768, height: 1024 });
    await gotoSettled(page, `/hrms/employees/${empId}`);
    await page
      .locator("#nexus-content button")
      .filter({ hasText: /تعديل|Edit/i })
      .first()
      .click();
    await assertDialogLayoutAndCapture(
      page,
      "05-emp-edit-ar-light-768.png",
      "Employee Edit Modal",
      "ar",
    );
    await page.keyboard.press("Escape");

    // 6. Candidate Profile + Schedule Interview Dialog (AR Dark Laptop 1024px)
    await page.evaluate(() => {
      localStorage.setItem("theme", "dark");
      localStorage.setItem("scr_theme", "dark");
    });
    await page.setViewportSize({ width: 1024, height: 768 });
    await gotoSettled(page, `/hrms/recruitment/${candId}`);
    const candText = await page.locator("#nexus-content").innerText();
    assertNoRawTranslationKeys(candText, "/hrms/recruitment/[id] (AR Dark)");
    const interviewsTab = page.getByRole("tab", { name: /المقابلات|Interviews/i }).first();
    if (await interviewsTab.isVisible({ timeout: 2_000 }).catch(() => false)) {
      await interviewsTab.click();
      await page.waitForTimeout(200);
    }
    const scheduleBtn = page.getByRole("button", { name: /جدولة|Schedule Interview/i }).first();
    if (await scheduleBtn.isVisible({ timeout: 3_000 }).catch(() => false)) {
      await scheduleBtn.click();
      await assertDialogLayoutAndCapture(
        page,
        "06-interview-schedule-ar-dark-1024.png",
        "Schedule Interview Modal",
        "ar",
      );
      await page.keyboard.press("Escape");
    }

    // 7. Attendance Manual Punch Modal (AR Light Mobile 390px)
    await page.evaluate(() => {
      localStorage.setItem("theme", "light");
      localStorage.setItem("scr_theme", "light");
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await gotoSettled(page, "/hrms/attendance");
    const punchBtn = page.getByRole("button", { name: /تسجيل|بصمة|Manual Punch/i }).first();
    await punchBtn.click();
    await assertDialogLayoutAndCapture(
      page,
      "07-attendance-manual-punch-ar-light-390.png",
      "Manual Punch Modal",
      "ar",
    );
    await page.keyboard.press("Escape");

    // 8. Leaves Requests Tab + Leave Request Modal (AR Light Desktop 1280px)
    await page.setViewportSize({ width: 1280, height: 800 });
    await gotoSettled(page, "/hrms/leaves");
    const reqTabBtn = page.getByRole("button", { name: /طلبات الإجازات|Leave Requests/i }).first();
    await reqTabBtn.click();
    await page.waitForTimeout(250);
    const leaveBtn = page.getByRole("button", { name: /تقديم طلب إجازة|Submit Request/i }).first();
    await leaveBtn.click();
    await assertDialogLayoutAndCapture(
      page,
      "08-leave-request-ar-light-1280.png",
      "Leave Request Modal",
      "ar",
    );
    await page.keyboard.press("Escape");

    // 9. Payroll Period & Run View + Create Period Modal (AR Dark 1920px & 1440px)
    await page.evaluate(() => {
      localStorage.setItem("theme", "dark");
      localStorage.setItem("scr_theme", "dark");
    });
    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoSettled(page, "/hrms/payroll");
    const payrollText = await page.locator("#nexus-content").innerText();
    assertNoRawTranslationKeys(payrollText, "/hrms/payroll (AR Dark)");
    const periodBtn = page.getByRole("button", { name: /إنشاء فترة مالية|Create Period/i }).first();
    await periodBtn.click();
    await assertDialogLayoutAndCapture(
      page,
      "09-payroll-create-period-ar-dark-1440.png",
      "Payroll Create Period Modal",
      "ar",
    );
    await page.keyboard.press("Escape");

    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.waitForTimeout(250);
    const overflow1920 = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2,
    );
    expect(overflow1920).toBe(false);
    await page.screenshot({
      path: path.join(CLOSURE_SCREENSHOT_DIR, "10-payroll-ar-dark-1920.png"),
      fullPage: true,
    });
  });
});
