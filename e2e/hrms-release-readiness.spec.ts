import { test, expect, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const FRONTEND_URL = "http://localhost:3000";
const BACKEND_URL = "http://localhost:5035";
const TENANT_ID = "944caec0-f3fd-454c-878a-da833a3c7c6c";
const BRANCH_NAME = "Gezira Main Campus";

const PSQL_PATH = process.env.PSQL_PATH ?? "C:\\Program Files\\PostgreSQL\\18\\bin\\psql.exe";
const PG_HOST = process.env.PGHOST ?? "localhost";
const PG_USER = process.env.PGUSER ?? "postgres";
const PG_DATABASE = process.env.PGDATABASE ?? "SCRIPE_UAT";

const RR_SCREENSHOT_DIR =
  "D:\\Projects\\Scripe\\SCRIPE\\docs\\hrms\\final-quality-gate\\screenshots\\release-readiness";

const RR_EMP_NAME = "نَادِيَة مَحْمُود حَسَن";
const RR_EMP_EMAIL = "rr.emp1@scripe-dev.local";
const RR_DEPT_CODE = "DEPT-RR-01";
const RR_SCHED_CODE = "SCHED-RR-SUNTHU";
const RR_PERIOD_NAME = "RR February 2027 Payroll";
const RR_RUN_TITLE = "RR Feb 2027 Draft Run";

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

function cleanupReleaseReadinessData(): void {
  const empFilter = `email = '${RR_EMP_EMAIL}' OR full_name LIKE '${RR_EMP_NAME}%'`;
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
                SELECT id FROM hrms.payroll_periods
                WHERE tenant_id = '${TENANT_ID}' AND name LIKE 'RR %'
              )
          )
      );

    DELETE FROM hrms.payroll_employee_results
    WHERE tenant_id = '${TENANT_ID}'
      AND payroll_run_id IN (
        SELECT id FROM hrms.payroll_runs
        WHERE tenant_id = '${TENANT_ID}'
          AND payroll_period_id IN (
            SELECT id FROM hrms.payroll_periods
            WHERE tenant_id = '${TENANT_ID}' AND name LIKE 'RR %'
          )
      );

    DELETE FROM hrms.payroll_runs
    WHERE tenant_id = '${TENANT_ID}'
      AND payroll_period_id IN (
        SELECT id FROM hrms.payroll_periods
        WHERE tenant_id = '${TENANT_ID}' AND name LIKE 'RR %'
      );

    DELETE FROM hrms.payroll_periods
    WHERE tenant_id = '${TENANT_ID}' AND (name LIKE 'RR %' OR tenant_id IS NULL);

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

    DELETE FROM hrms.staff_schedule_assignments
    WHERE tenant_id = '${TENANT_ID}'
      AND (staff_member_id IN (SELECT id FROM hrms.staff_members WHERE tenant_id = '${TENANT_ID}' AND (${empFilter}))
           OR work_schedule_id IN (SELECT id FROM hrms.work_schedules WHERE tenant_id = '${TENANT_ID}' AND code = '${RR_SCHED_CODE}'));

    DELETE FROM hrms.work_schedule_days
    WHERE work_schedule_id IN (SELECT id FROM hrms.work_schedules WHERE tenant_id = '${TENANT_ID}' AND code = '${RR_SCHED_CODE}');

    DELETE FROM hrms.work_schedules
    WHERE tenant_id = '${TENANT_ID}' AND code = '${RR_SCHED_CODE}';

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

    DELETE FROM hrms.staff_members
    WHERE tenant_id = '${TENANT_ID}' AND (${empFilter});

    DELETE FROM organizationcore.departments
    WHERE tenant_id = '${TENANT_ID}' AND code = '${RR_DEPT_CODE}';

    DELETE FROM hrms.outbox_messages
    WHERE content LIKE '%rr.emp1%' OR content LIKE '%${RR_EMP_NAME}%' OR content LIKE '%RR %' OR content LIKE '%${RR_SCHED_CODE}%';

    DELETE FROM organizationcore.outbox_messages
    WHERE content LIKE '%${RR_DEPT_CODE}%';
  `;
  runPsql(sql);
}

async function apiLogin(page: Page, email: string, password: string) {
  const loginRes = await page.request.post(`${BACKEND_URL}/api/v1/auth/admin/login`, {
    headers: {
      "Content-Type": "application/json",
      "X-Request-Timestamp": Date.now().toString(),
      "X-Request-Nonce": crypto.randomUUID(),
    },
    data: { identifier: email, password },
  });
  expect(loginRes.status(), `Login failed for ${email}`).toBe(200);
  const json = await loginRes.json();
  const token: string = json.accessToken ?? json.token;
  const meRes = await page.request.get(`${BACKEND_URL}/api/v1/Admins/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  expect(meRes.status()).toBe(200);
  const csrfToken = meRes.headers()["x-csrf-token"] ?? loginRes.headers()["x-csrf-token"] ?? "";
  return { token, csrfToken };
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

async function loginUi(
  page: Page,
  email: string,
  password: string,
  lang: "en" | "ar" = "en",
  theme: "light" | "dark" = "light",
) {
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
  await page.waitForURL((url) => !url.pathname.includes("/login"), { timeout: 30_000 });
  await page.waitForLoadState("networkidle");
}

function assertNoRawTranslationKeys(bodyText: string, route: string) {
  const suspicious = bodyText.match(
    /\b(hrms|organization|staffMember|attendance|leaves|recruitment)\.[a-zA-Z0-9_]+\.[a-zA-Z0-9_.]+\b/g,
  );
  expect(
    suspicious ?? [],
    `Raw translation keys found on ${route}: ${(suspicious ?? []).join(", ")}`,
  ).toHaveLength(0);
}

test.describe("SCRIPE HRMS — Final Release-Readiness Reconciliation, Security & 4-Mode Visual Audit", () => {
  test.describe.configure({ mode: "serial", timeout: 420_000 });

  test.beforeAll(() => {
    fs.mkdirSync(RR_SCREENSHOT_DIR, { recursive: true });
    cleanupReleaseReadinessData();
  });

  test.beforeEach(() => {
    cleanupReleaseReadinessData();
  });

  test.afterEach(() => {
    cleanupReleaseReadinessData();
  });

  test.afterAll(() => {
    cleanupReleaseReadinessData();
  });

  test("RR-1: Next.js 16.4.6 Proxy SSR Auth Guard, Cache Tenant Isolation, Language Switch State Preservation, Scenario C Partial Edit & Scenario D WorkSchedule + Incomplete Attendance + Finalized Timestamp", async ({
    page,
  }) => {
    // 1. Verify Next.js 16.4.6 server-side proxy guard (unauthenticated /profile redirects to /login?redirect=%2Fprofile)
    await page.context().clearCookies();
    const ssrGuardRes = await page.request.get(`${FRONTEND_URL}/profile`, { maxRedirects: 0 });
    expect([302, 307, 308]).toContain(ssrGuardRes.status());
    const location = ssrGuardRes.headers()["location"] ?? "";
    expect(location).toContain("/login");
    expect(location).toContain("redirect=%2Fprofile");

    // 2. Verify React Query & Tenant Session Isolation when switching admin accounts (Desert Falcons -> Al-Ahly)
    await loginUi(page, "falcon.admin@scripe-dev.local", "P@ssw0rd", "en", "light");
    await page.goto(`${FRONTEND_URL}/hrms/employees`);
    await page.waitForLoadState("networkidle");
    const falconBody = await page.locator("body").innerText();
    expect(falconBody).not.toContain("EMP-000001"); // Al-Ahly staff must never appear for Desert Falcons

    await loginUi(page, "ahly.admin@scripe-dev.local", "P@ssw0rd", "en", "light");
    await page.goto(`${FRONTEND_URL}/hrms/employees`);
    await page.waitForLoadState("networkidle");
    await expect(page.locator("body")).toContainText("EMP-000001");

    // 3. Setup Scenario C + D test fixtures via authenticated Al-Ahly API
    const auth = await apiLogin(page, "ahly.admin@scripe-dev.local", "P@ssw0rd");
    const branchesRes = await page.request.get(
      `${BACKEND_URL}/api/v1/Branches?page=1&pageSize=50`,
      {
        headers: authHeaders(auth.token),
      },
    );
    const branchesJson = await branchesRes.json();
    const branch = (Array.isArray(branchesJson) ? branchesJson : branchesJson.items).find(
      (b: { name?: string }) => (b.name ?? "").includes(BRANCH_NAME),
    );
    expect(branch).toBeTruthy();

    const deptRes = await page.request.post(`${BACKEND_URL}/api/v1/Departments`, {
      headers: authHeaders(auth.token, auth.csrfToken),
      data: {
        branchId: branch.id,
        code: RR_DEPT_CODE,
        name: "Release Readiness Academy",
        nameEn: "Release Readiness Academy",
        nameAr: "أكاديمية الجاهزية للإطلاق",
      },
    });
    expect([200, 201]).toContain(deptRes.status());
    const deptJson = await deptRes.json();
    const deptId: string = deptJson.id ?? deptJson;

    const empRes = await page.request.post(`${BACKEND_URL}/api/v1/staff-members`, {
      headers: authHeaders(auth.token, auth.csrfToken),
      data: {
        fullName: RR_EMP_NAME,
        email: RR_EMP_EMAIL,
        phone: "01022334455",
        homeBranchId: branch.id,
        primaryDepartmentId: deptId,
        jobTitle: "Academy Analyst",
        hireDate: "2026-01-01T00:00:00Z",
        isActive: true,
      },
    });
    expect([200, 201]).toContain(empRes.status());
    const empJson = await empRes.json();
    const empId: string = typeof empJson === "string" ? empJson : empJson.id;
    const empDetailRes = await page.request.get(`${BACKEND_URL}/api/v1/staff-members/${empId}`, {
      headers: authHeaders(auth.token),
    });
    expect(empDetailRes.status()).toBe(200);
    const empCode: string = (await empDetailRes.json()).employeeCode ?? "";
    expect(empCode).toMatch(/^EMP-/);

    // Scenario C UI: Open Edit Profile, verify +20 default & phone validation in EN & AR, edit ONLY FullName in UI, reload, verify Email/Phone/Dept/Status/HireDate preserved
    await page.goto(`${FRONTEND_URL}/hrms/employees/${empId}`);
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: /Edit Profile/i }).click();
    const editDialog = page.getByRole("dialog");
    await expect(editDialog).toBeVisible();
    await expect(editDialog).toContainText("+20");

    // Verify invalid phone rejection in EN
    await editDialog.locator("#edit-phone").fill("01399887766");
    await editDialog.getByRole("button", { name: /Save Changes/i }).click();
    await expect(editDialog).toContainText(/010|011|012|015|Egyptian|mobile/i);

    // Restore valid phone & update ONLY fullName, then save
    await editDialog.locator("#edit-phone").fill("01022334455");
    await editDialog.locator("#edit-full-name").fill(`${RR_EMP_NAME} - الأولى`);
    await editDialog.getByRole("button", { name: /Save Changes/i }).click();
    await expect(editDialog).toBeHidden({ timeout: 15_000 });

    // Switch language to AR while inspecting employee profile & verify persistence + Arabic UI direction
    await page.evaluate(() => {
      localStorage.setItem("scr_lang", "ar");
      localStorage.setItem("scr_pref_lang", "ar");
      document.cookie = "scr_lang=ar; path=/; max-age=31536000; samesite=lax";
    });
    await page.reload({ waitUntil: "networkidle" });
    await expect.poll(() => page.evaluate(() => document.documentElement.dir)).toBe("rtl");
    await expect(page.locator("body")).toContainText(`${RR_EMP_NAME} - الأولى`);
    await expect(page.locator("body")).toContainText(RR_EMP_EMAIL);
    await expect(page.locator("body")).toContainText("+201022334455");
    await expect(page.locator("body")).toContainText("أكاديمية الجاهزية للإطلاق");
    assertNoRawTranslationKeys(await page.locator("body").innerText(), "/hrms/employees/[id] (AR)");

    // Switch back to EN Light cleanly for API + UI checks
    await page.evaluate(() => {
      localStorage.setItem("scr_lang", "en");
      localStorage.setItem("scr_pref_lang", "en");
      document.cookie = "scr_lang=en; path=/; max-age=31536000; samesite=lax";
    });

    // Scenario D: Configure WorkSchedule + Assign + Compensation + Incomplete Attendance + Leave + Attendance-Leave Reconciliation + Finalized Payroll Reload Check
    const compRes = await page.request.post(`${BACKEND_URL}/api/v1/compensation`, {
      headers: authHeaders(auth.token, auth.csrfToken),
      data: {
        staffMemberId: empId,
        wageBasis: "Monthly",
        baseRate: 12000,
        currency: "EGP",
        effectiveFrom: "2027-02-01",
        effectiveTo: "2027-12-31",
        changeReason: "RR Baseline Compensation",
      },
    });
    expect([200, 201]).toContain(compRes.status());

    // Recurring allowance + One-time incentive + Deduction
    for (const c of [
      {
        category: "Allowance",
        frequency: "MonthlyRecurring",
        title: "Transport Allowance",
        amount: 1000,
        isTaxable: true,
        isSubjectToSocialInsurance: true,
      },
      {
        category: "Bonus",
        frequency: "OneTime",
        title: "Spot Award",
        amount: 2000,
        isTaxable: true,
        isSubjectToSocialInsurance: false,
      },
      {
        category: "Deduction",
        frequency: "OneTime",
        title: "Loan Installment",
        amount: 500,
        isTaxable: false,
        isSubjectToSocialInsurance: false,
      },
    ]) {
      const cr = await page.request.post(`${BACKEND_URL}/api/v1/compensation-components`, {
        headers: authHeaders(auth.token, auth.csrfToken),
        data: {
          staffMemberId: empId,
          currency: "EGP",
          effectiveFrom: "2027-02-01",
          effectiveTo: "2027-02-28",
          ...c,
        },
      });
      expect([200, 201]).toContain(cr.status());
    }

    // Create WorkSchedule (Sun-Thu working, Fri-Sat rest)
    const wsRes = await page.request.post(`${BACKEND_URL}/api/v1/work-schedules`, {
      headers: authHeaders(auth.token, auth.csrfToken),
      data: {
        name: "RR Sun-Thu Schedule",
        code: RR_SCHED_CODE,
        graceLateMinutes: 15,
        graceEarlyDepartureMinutes: 15,
        days: [0, 1, 2, 3, 4, 5, 6].map((dow) => ({
          dayOfWeek: dow,
          isWorkingDay: dow !== 5 && dow !== 6,
          startTime: dow !== 5 && dow !== 6 ? "09:00" : null,
          endTime: dow !== 5 && dow !== 6 ? "17:00" : null,
          breakMinutes: dow !== 5 && dow !== 6 ? 60 : 0,
          expectedHours: dow !== 5 && dow !== 6 ? 7 : 0,
        })),
      },
    });
    expect([200, 201]).toContain(wsRes.status());
    const wsGuid =
      runPsql(
        `SELECT id::text FROM hrms.work_schedules WHERE tenant_id = '${TENANT_ID}' AND code = '${RR_SCHED_CODE}' LIMIT 1;`,
      ) || "c3333b17-61de-44e6-8ef9-b126e282d220";

    // Import 1 Complete Attendance Punch + 1 Incomplete Attendance Punch (CheckIn only, missing CheckOut)
    const impRes = await page.request.post(`${BACKEND_URL}/api/v1/attendance-records/import`, {
      headers: authHeaders(auth.token, auth.csrfToken),
      data: {
        csvContent: [
          "EmployeeCode,Date,CheckInTime,CheckOutTime,Timezone",
          `${empCode},2027-02-01,09:00:00,17:00:00,UTC`,
          `${empCode},2027-02-02,09:05:00,,UTC`,
        ].join("\n"),
        defaultTimezone: "UTC",
        overwriteExistingNonCorrected: true,
      },
    });
    expect([200, 201]).toContain(impRes.status());
    const impJson = await impRes.json();
    expect(impJson.createdCount).toBe(2);

    const attListRes = await page.request.get(
      `${BACKEND_URL}/api/v1/attendance-records?startDate=2027-02-01&endDate=2027-02-02`,
      { headers: authHeaders(auth.token) },
    );
    expect(attListRes.status()).toBe(200);
    const attRows = await attListRes.json();
    const incompleteRow = attRows.find(
      (r: { employeeCode?: string; date?: string }) =>
        r.employeeCode === empCode && r.date === "2027-02-02",
    );
    expect(incompleteRow).toBeTruthy();
    expect(incompleteRow.status).toBe("Incomplete");
    const staffGuid: string = incompleteRow.staffMemberId;

    // Assign Work Schedule using resolved staffGuid & wsGuid & verify schedule-aware Leave calculation excludes Fri/Sat rest days
    const assignRes = await page.request.post(`${BACKEND_URL}/api/v1/schedule-assignments`, {
      headers: authHeaders(auth.token, auth.csrfToken),
      data: {
        staffMemberId: staffGuid,
        workScheduleId: wsGuid,
        effectiveStartDate: "2027-02-01",
        effectiveEndDate: null,
        isPrimary: true,
      },
    });
    expect([200, 201]).toContain(assignRes.status());

    // Submit Leave spanning Thu Feb 11 -> Sun Feb 14 (Thu + Sun = 2 chargeable days; Fri + Sat = 2 rest days)
    const calcRes = await page.request.post(
      `${BACKEND_URL}/api/v1/leave-requests/calculate-working-days`,
      {
        headers: authHeaders(auth.token, auth.csrfToken),
        data: { staffMemberId: empId, startDate: "2027-02-11", endDate: "2027-02-14" },
      },
    );
    expect(calcRes.status()).toBe(200);
    const calcJson = await calcRes.json();
    expect(calcJson.hasScheduleAssigned).toBe(true);
    expect(calcJson.totalCalendarDays).toBe(4);
    expect(calcJson.restDaysCount).toBe(2);
    expect(calcJson.workingDaysCount).toBe(2);

    // Opening Balance 21 + Annual Leave Approval -> Attendance reconciled to OnLeave
    const ltRes = await page.request.get(`${BACKEND_URL}/api/v1/leave-types`, {
      headers: authHeaders(auth.token),
    });
    const leaveTypeId: string = (await ltRes.json())[0].id;
    await page.request.post(
      `${BACKEND_URL}/api/v1/leave-balances/staff/${empId}/opening?year=2027`,
      {
        headers: authHeaders(auth.token, auth.csrfToken),
        data: { openingBalanceDays: 21, reason: "RR 2027 Balance" },
      },
    );
    const lrRes = await page.request.post(`${BACKEND_URL}/api/v1/leave-requests`, {
      headers: authHeaders(auth.token, auth.csrfToken),
      data: {
        staffMemberId: empId,
        leaveTypeId,
        startDate: "2027-02-11",
        endDate: "2027-02-14",
        reason: "RR Scheduled Leave",
      },
    });
    expect([200, 201]).toContain(lrRes.status());
    const lrId: string = (await lrRes.json()).id;
    const appRes = await page.request.post(`${BACKEND_URL}/api/v1/leave-requests/${lrId}/approve`, {
      headers: authHeaders(auth.token, auth.csrfToken),
      data: { decisionReason: "Approved RR" },
    });
    expect([200, 204]).toContain(appRes.status());

    // Check Attendance reconciliation created OnLeave rows for Feb 11-14
    const recAttRes = await page.request.get(
      `${BACKEND_URL}/api/v1/attendance-records?startDate=2027-02-11&endDate=2027-02-14`,
      { headers: authHeaders(auth.token) },
    );
    const recAtt = (await recAttRes.json()).filter(
      (r: { employeeCode?: string }) => r.employeeCode === empCode,
    );
    expect(recAtt.some((r: { status?: string }) => r.status === "OnLeave")).toBe(true);

    // Payroll Run -> Finalize -> Payment Ref -> RELOAD /hrms/payroll and verify real FinalizedAtUtc (NOT 1/1/1970!) + PaymentRef!
    const pRes = await page.request.post(`${BACKEND_URL}/api/v1/payroll-periods`, {
      headers: authHeaders(auth.token, auth.csrfToken),
      data: {
        year: 2027,
        month: 2,
        name: RR_PERIOD_NAME,
        startDate: "2027-02-01",
        endDate: "2027-02-28",
      },
    });
    expect([200, 201]).toContain(pRes.status());
    const pJson = await pRes.json();
    const pId: string = typeof pJson === "string" ? pJson : pJson.id;

    const rRes = await page.request.post(`${BACKEND_URL}/api/v1/payroll-runs`, {
      headers: authHeaders(auth.token, auth.csrfToken),
      data: { payrollPeriodId: pId, notes: RR_RUN_TITLE },
    });
    expect([200, 201]).toContain(rRes.status());
    const rJson = await rRes.json();
    const rId: string = typeof rJson === "string" ? rJson : rJson.id;

    const finRes = await page.request.post(`${BACKEND_URL}/api/v1/payroll-runs/${rId}/finalize`, {
      headers: authHeaders(auth.token, auth.csrfToken),
      data: { notes: "Seal Feb 2027", forceOverrideReviewAlerts: true },
    });
    expect(finRes.status()).toBe(200);

    const payRes = await page.request.post(
      `${BACKEND_URL}/api/v1/payroll-runs/${rId}/payment-reference`,
      {
        headers: authHeaders(auth.token, auth.csrfToken),
        data: {
          referenceNumber: "RR-BANK-2027-02",
          paymentMethod: "BankTransfer",
          notes: "NBE batch",
        },
      },
    );
    expect(payRes.status()).toBe(200);

    // Reload GetPayrollRunById API directly & verify FinalizedAtUtc is non-null real year (>= 2026)
    const runReloadRes = await page.request.get(`${BACKEND_URL}/api/v1/payroll-runs/${rId}`, {
      headers: authHeaders(auth.token),
    });
    expect(runReloadRes.status()).toBe(200);
    const runReloadJson = await runReloadRes.json();
    expect(runReloadJson.finalizedAtUtc).toBeTruthy();
    expect(new Date(runReloadJson.finalizedAtUtc).getUTCFullYear()).toBeGreaterThanOrEqual(2026);
    expect(runReloadJson.paymentReference).toBe("RR-BANK-2027-02");

    await page.goto(`${FRONTEND_URL}/hrms/payroll`);
    await page.waitForLoadState("networkidle");
    await expect(page.locator("body")).toContainText(RR_PERIOD_NAME);
    const payrollText = await page.locator("body").innerText();
    expect(payrollText).not.toContain("1/1/1970");
    await expect(page.locator("body")).toContainText("RR-BANK-2027-02");
    await page.screenshot({
      path: path.join(RR_SCREENSHOT_DIR, "01-payroll-finalized-fixed-en-light.png"),
      fullPage: true,
    });
  });

  test("RR-2: Comprehensive 4-Mode (EN/AR x Light/Dark) & 8-Viewport Responsive + Mobile Nav + Visual Screenshot Matrix across All HRMS Screens", async ({
    page,
  }) => {
    // Allow per-user rate limit window to reset cleanly before multi-mode sweep
    await page.waitForTimeout(45_000);

    const viewports = [
      { width: 320, height: 640 },
      { width: 360, height: 740 },
      { width: 390, height: 844 },
      { width: 768, height: 1024 },
      { width: 1024, height: 768 },
      { width: 1280, height: 800 },
      { width: 1440, height: 900 },
      { width: 1920, height: 1080 },
    ];

    const screens = [
      "/organization/departments",
      "/hrms/recruitment",
      "/hrms/employees",
      "/hrms/attendance",
      "/hrms/leaves",
      "/hrms/payroll",
      "/hrms",
    ];

    const gotoSettled = async (route: string) => {
      await page.goto(`${FRONTEND_URL}${route}`);
      await page.waitForLoadState("networkidle");
      await page.waitForFunction(
        () => {
          const text = document.body.innerText || "";
          const loading =
            text.includes("نحن نقوم بتجهيز كل شيء") || text.includes("getting everything ready");
          const main = document.querySelector("#nexus-content");
          return (
            !loading && Boolean(main && main.textContent && main.textContent.trim().length > 20)
          );
        },
        null,
        { timeout: 25_000 },
      );
      await page.waitForTimeout(300);
    };

    // 1. EN + Light desktop + Mobile 320px/360px
    await loginUi(page, "ahly.admin@scripe-dev.local", "P@ssw0rd", "en", "light");
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const [slug, shot] of [
      ["/organization/departments", "02-departments-en-light-1440.png"],
      ["/hrms/recruitment", "03-recruitment-en-light-1440.png"],
      ["/hrms/leaves", "04-leaves-en-light-1440.png"],
    ] as const) {
      await gotoSettled(slug);
      assertNoRawTranslationKeys(await page.locator("body").innerText(), slug);
      await page.screenshot({ path: path.join(RR_SCREENSHOT_DIR, shot), fullPage: true });
    }

    // 2. EN + Dark desktop (1280x800) + capture
    await page.evaluate(() => {
      localStorage.setItem("theme", "dark");
      localStorage.setItem("scr_theme", "dark");
    });
    await page.setViewportSize({ width: 1280, height: 800 });
    await gotoSettled("/hrms/employees");
    assertNoRawTranslationKeys(await page.locator("body").innerText(), "/hrms/employees (EN Dark)");
    await page.screenshot({
      path: path.join(RR_SCREENSHOT_DIR, "05-employees-en-dark-1280.png"),
      fullPage: true,
    });

    // 3. AR + Light desktop + mobile 360px & RTL verification
    await page.evaluate(() => {
      localStorage.setItem("scr_lang", "ar");
      localStorage.setItem("scr_pref_lang", "ar");
      localStorage.setItem("theme", "light");
      localStorage.setItem("scr_theme", "light");
      document.cookie = "scr_lang=ar; path=/; max-age=31536000; samesite=lax";
    });
    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoSettled("/organization/departments");
    await expect.poll(() => page.evaluate(() => document.documentElement.dir)).toBe("rtl");
    assertNoRawTranslationKeys(
      await page.locator("body").innerText(),
      "/organization/departments (AR Light)",
    );
    await page.screenshot({
      path: path.join(RR_SCREENSHOT_DIR, "06-departments-ar-light-1440.png"),
      fullPage: true,
    });

    await gotoSettled("/hrms/payroll");
    const payrollArBody = await page.locator("body").innerText();
    assertNoRawTranslationKeys(payrollArBody, "/hrms/payroll (AR Light)");
    expect(payrollArBody).not.toContain(
      "Create your first payroll period with start and end dates",
    );
    expect(payrollArBody).not.toContain("Generate a draft payroll run to calculate gross earnings");
    await page.screenshot({
      path: path.join(RR_SCREENSHOT_DIR, "07-payroll-ar-light-1440.png"),
      fullPage: true,
    });

    // 4. AR + Dark Mobile 360px & 320px + All 8 viewports overflow check across core HRMS routes
    await page.evaluate(() => {
      localStorage.setItem("theme", "dark");
      localStorage.setItem("scr_theme", "dark");
    });

    // Check mobile viewport screenshot (360x740 AR Dark)
    await page.setViewportSize({ width: 360, height: 740 });
    await gotoSettled("/hrms/employees");
    const mainWidth360 = await page.evaluate(
      () => document.querySelector("#nexus-content")?.getBoundingClientRect().width ?? 0,
    );
    expect(
      mainWidth360,
      "Main content at 360px must not be squished by desktop secondary rail",
    ).toBeGreaterThan(240);
    await page.screenshot({
      path: path.join(RR_SCREENSHOT_DIR, "08-employees-ar-dark-360-mobile.png"),
      fullPage: true,
    });

    // Check 8 viewports without excessive API churn
    for (const vp of viewports) {
      await page.setViewportSize(vp);
      const route = screens[viewports.indexOf(vp) % screens.length];
      await gotoSettled(route);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 2,
      );
      expect(overflow, `Overflow at ${vp.width}px on ${route} (AR Dark)`).toBe(false);
    }

    // Check remaining HRMS screens at mobile 320px + tablet 768px in AR Dark
    for (const vp of [
      { width: 320, height: 640 },
      { width: 768, height: 1024 },
    ]) {
      await page.setViewportSize(vp);
      for (const route of ["/hrms/attendance", "/hrms/leaves", "/hrms/recruitment"]) {
        await gotoSettled(route);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth + 2,
        );
        expect(overflow, `Overflow at ${vp.width}px on ${route}`).toBe(false);
      }
    }

    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoSettled("/hrms/leaves");
    assertNoRawTranslationKeys(await page.locator("body").innerText(), "/hrms/leaves (AR Dark)");
    await page.screenshot({
      path: path.join(RR_SCREENSHOT_DIR, "09-leaves-ar-dark-1440.png"),
      fullPage: true,
    });
  });
});
