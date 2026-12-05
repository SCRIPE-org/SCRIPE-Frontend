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

const SCREENSHOT_DIR =
  process.env.PLAYWRIGHT_SCREENSHOT_DIR ??
  "D:\\Projects\\Scripe\\SCRIPE\\docs\\hrms\\final-quality-gate\\screenshots\\quality-gate";

const QG_DEPT_ROOT_CODE = "DEPT-QG-ROOT";
const QG_DEPT_SUB_CODE = "DEPT-QG-SUB";
const QG_EMP_1_NAME_RAW = "  مُحَمَّد عَبْدُ الرَّحْمَنِ السَّيِّد  ";
const QG_EMP_1_NAME_TRIM = "مُحَمَّد عَبْدُ الرَّحْمَنِ السَّيِّد";
const QG_EMP_1_EMAIL = "qg.emp1@scripe-dev.local";
const QG_EMP_2_NAME = "QG Second Statutory Employee";
const QG_EMP_2_EMAIL = "qg.emp2@scripe-dev.local";
const QG_CAND_FUTURE_NAME = "QG Future Hire Candidate";
const QG_CAND_FUTURE_EMAIL = "qg.future@scripe-dev.local";
const QG_PERIOD_NAME = "QG January 2027 Payroll";
const QG_RUN_TITLE = "QG January 2027 Draft Run";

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

function cleanupQualityGateSyntheticData(): void {
  const empFilter = `
    email IN ('${QG_EMP_1_EMAIL}', '${QG_EMP_2_EMAIL}', '${QG_CAND_FUTURE_EMAIL}')
    OR full_name IN ('${QG_EMP_1_NAME_TRIM}', '${QG_EMP_2_NAME}', '${QG_CAND_FUTURE_NAME}')
  `;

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
                WHERE tenant_id = '${TENANT_ID}' AND name LIKE 'QG %'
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
            WHERE tenant_id = '${TENANT_ID}' AND name LIKE 'QG %'
          )
      );

    DELETE FROM hrms.payroll_runs
    WHERE tenant_id = '${TENANT_ID}'
      AND payroll_period_id IN (
        SELECT id FROM hrms.payroll_periods
        WHERE tenant_id = '${TENANT_ID}' AND name LIKE 'QG %'
      );

    DELETE FROM hrms.payroll_periods
    WHERE tenant_id = '${TENANT_ID}' AND name LIKE 'QG %';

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
    WHERE tenant_id = '${TENANT_ID}'
      AND staff_member_id IN (SELECT id FROM hrms.staff_members WHERE tenant_id = '${TENANT_ID}' AND (${empFilter}));

    DELETE FROM hrms.leave_requests
    WHERE tenant_id = '${TENANT_ID}'
      AND staff_member_id IN (SELECT id FROM hrms.staff_members WHERE tenant_id = '${TENANT_ID}' AND (${empFilter}));

    DELETE FROM hrms.leave_balances
    WHERE tenant_id = '${TENANT_ID}'
      AND staff_member_id IN (SELECT id FROM hrms.staff_members WHERE tenant_id = '${TENANT_ID}' AND (${empFilter}));

    DELETE FROM hrms.compensation_components
    WHERE tenant_id = '${TENANT_ID}'
      AND staff_member_id IN (SELECT id FROM hrms.staff_members WHERE tenant_id = '${TENANT_ID}' AND (${empFilter}));

    DELETE FROM hrms.compensation_records
    WHERE tenant_id = '${TENANT_ID}'
      AND staff_member_id IN (SELECT id FROM hrms.staff_members WHERE tenant_id = '${TENANT_ID}' AND (${empFilter}));

    DELETE FROM hrms.employment_contracts
    WHERE tenant_id = '${TENANT_ID}'
      AND staff_member_id IN (SELECT id FROM hrms.staff_members WHERE tenant_id = '${TENANT_ID}' AND (${empFilter}));

    DELETE FROM hrms.staff_documents
    WHERE tenant_id = '${TENANT_ID}'
      AND staff_member_id IN (SELECT id FROM hrms.staff_members WHERE tenant_id = '${TENANT_ID}' AND (${empFilter}));

    DELETE FROM hrms.staff_personal_records
    WHERE tenant_id = '${TENANT_ID}'
      AND staff_member_id IN (SELECT id FROM hrms.staff_members WHERE tenant_id = '${TENANT_ID}' AND (${empFilter}));

    DELETE FROM hrms.employment_lifecycle_changes
    WHERE tenant_id = '${TENANT_ID}'
      AND staff_member_id IN (SELECT id FROM hrms.staff_members WHERE tenant_id = '${TENANT_ID}' AND (${empFilter}));

    DELETE FROM hrms.additional_department_assignments
    WHERE tenant_id = '${TENANT_ID}'
      AND staff_member_id IN (SELECT id FROM hrms.staff_members WHERE tenant_id = '${TENANT_ID}' AND (${empFilter}));

    DELETE FROM hrms.candidate_activities
    WHERE tenant_id = '${TENANT_ID}'
      AND candidate_id IN (SELECT id FROM hrms.candidates WHERE tenant_id = '${TENANT_ID}' AND email = '${QG_CAND_FUTURE_EMAIL}');

    DELETE FROM hrms.candidate_interviews
    WHERE tenant_id = '${TENANT_ID}'
      AND candidate_id IN (SELECT id FROM hrms.candidates WHERE tenant_id = '${TENANT_ID}' AND email = '${QG_CAND_FUTURE_EMAIL}');

    DELETE FROM hrms.candidate_documents
    WHERE tenant_id = '${TENANT_ID}'
      AND candidate_id IN (SELECT id FROM hrms.candidates WHERE tenant_id = '${TENANT_ID}' AND email = '${QG_CAND_FUTURE_EMAIL}');

    DELETE FROM hrms.candidates
    WHERE tenant_id = '${TENANT_ID}' AND email = '${QG_CAND_FUTURE_EMAIL}';

    DELETE FROM hrms.staff_members
    WHERE tenant_id = '${TENANT_ID}' AND (${empFilter});

    DELETE FROM organizationcore.departments
    WHERE tenant_id = '${TENANT_ID}' AND code IN ('${QG_DEPT_SUB_CODE}', '${QG_DEPT_ROOT_CODE}');

    DELETE FROM hrms.outbox_messages
    WHERE content LIKE '%qg.%' OR content LIKE '%${QG_EMP_1_NAME_TRIM}%' OR content LIKE '%QG %';

    DELETE FROM organizationcore.outbox_messages
    WHERE content LIKE '%DEPT-QG-%';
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

function futureDateStr(daysAhead: number): string {
  const d = new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);
  return d.toISOString().split("T")[0];
}

test.describe("SCRIPE HRMS Final Quality Gate — Functional, Validation, Security & Responsive E2E", () => {
  test.describe.configure({ mode: "serial", timeout: 420_000 });

  test.beforeAll(() => {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
    cleanupQualityGateSyntheticData();
  });

  test.beforeEach(() => {
    cleanupQualityGateSyntheticData();
  });

  test.afterEach(() => {
    cleanupQualityGateSyntheticData();
  });

  test.afterAll(() => {
    cleanupQualityGateSyntheticData();
  });

  test("Gate 1: Organization Parent/Child Depts, QuickAdd +20 Phone & Arabic Name UI, Partial Edit, Scenario C Future Hire, and All 8 Employee Profile Tabs", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    const server5xx: string[] = [];
    page.on("pageerror", (e) => pageErrors.push(e.message));
    page.on("response", (r) => {
      if (r.status() >= 500 && r.url().startsWith(BACKEND_URL)) {
        server5xx.push(`${r.status()} ${r.request().method()} ${r.url()}`);
      }
    });

    const auth = await apiLogin(page, "ahly.admin@scripe-dev.local", "P@ssw0rd");

    // Fetch Branch ID (encrypted)
    const branchesRes = await page.request.get(
      `${BACKEND_URL}/api/v1/Branches?page=1&pageSize=50`,
      {
        headers: authHeaders(auth.token),
      },
    );
    expect(branchesRes.status()).toBe(200);
    const branchesJson = await branchesRes.json();
    const branchItems = Array.isArray(branchesJson) ? branchesJson : (branchesJson.items ?? []);
    const branch = branchItems.find((b: { name?: string }) => (b.name ?? "").includes(BRANCH_NAME));
    expect(branch).toBeTruthy();

    // 1. Create Parent & Child Departments + Duplicate Code Refusal + Activate/Deactivate
    const rootDeptRes = await page.request.post(`${BACKEND_URL}/api/v1/Departments`, {
      headers: authHeaders(auth.token, auth.csrfToken),
      data: {
        code: QG_DEPT_ROOT_CODE,
        name: "QG Root Department",
        nameEn: "QG Root Department",
        nameAr: "قسم البوابة الرئيسي",
        branchId: branch.id,
        isActive: true,
      },
    });
    expect([200, 201]).toContain(rootDeptRes.status());
    const rootDeptJson = await rootDeptRes.json();
    const rootDeptId: string = rootDeptJson.id ?? rootDeptJson;

    const childDeptRes = await page.request.post(`${BACKEND_URL}/api/v1/Departments`, {
      headers: authHeaders(auth.token, auth.csrfToken),
      data: {
        code: QG_DEPT_SUB_CODE,
        name: "QG Child Department",
        nameEn: "QG Child Department",
        nameAr: "قسم البوابة الفرعي",
        branchId: branch.id,
        parentDepartmentId: rootDeptId,
        isActive: true,
      },
    });
    expect([200, 201]).toContain(childDeptRes.status());
    const childDeptJson = await childDeptRes.json();
    const childDeptId: string = childDeptJson.id ?? childDeptJson;

    // Duplicate department code prevention
    const dupDeptRes = await page.request.post(`${BACKEND_URL}/api/v1/Departments`, {
      headers: authHeaders(auth.token, auth.csrfToken),
      data: {
        code: QG_DEPT_ROOT_CODE,
        name: "Duplicate Dept",
        nameEn: "Duplicate Dept",
        nameAr: "قسم مكرر",
        branchId: branch.id,
        isActive: true,
      },
    });
    expect([400, 409]).toContain(dupDeptRes.status());

    // Deactivate & reactivate child dept (verify endpoints work cleanly)
    const deactivateRes = await page.request.patch(
      `${BACKEND_URL}/api/v1/Departments/${childDeptId}/status`,
      {
        headers: authHeaders(auth.token, auth.csrfToken),
        data: { isActive: false },
      },
    );
    expect([200, 204]).toContain(deactivateRes.status());
    const reactivateRes = await page.request.patch(
      `${BACKEND_URL}/api/v1/Departments/${childDeptId}/status`,
      {
        headers: authHeaders(auth.token, auth.csrfToken),
        data: { isActive: true },
      },
    );
    expect([200, 204]).toContain(reactivateRes.status());

    // 2. Quick Add Employee UI — Egypt +20 Default, Phone Rejections, Arabic Name Diacritics
    await loginUi(page, "ahly.admin@scripe-dev.local", "P@ssw0rd", "en", "light");
    await page.goto(`${FRONTEND_URL}/hrms/employees`);
    await page.waitForLoadState("networkidle");

    await page.getByRole("button", { name: "Add Employee" }).click();
    const quickAddDialog = page.getByRole("dialog");
    await expect(quickAddDialog).toBeVisible();

    // Egypt default calling code (+20) MUST be visible in PhoneInput
    await expect(quickAddDialog).toContainText("+20");

    // Fill Arabic name with diacritics and leading/trailing spaces
    const nameInput = quickAddDialog.locator("input[required]").first();
    await expect(nameInput).toHaveAttribute("dir", "auto");
    await nameInput.fill(QG_EMP_1_NAME_RAW);

    const emailInput = quickAddDialog.locator("input[type='email']");
    await expect(emailInput).toHaveAttribute("dir", "ltr");
    await emailInput.fill(QG_EMP_1_EMAIL);

    // Select Branch & Child Department
    const selects = quickAddDialog.getByRole("combobox");
    await selects.nth(0).click();
    await page.getByRole("option", { name: new RegExp(BRANCH_NAME) }).click();
    await expect(selects.nth(1)).toBeEnabled({ timeout: 10_000 });
    await selects.nth(1).click();
    await page.getByRole("option", { name: /QG Child Department/i }).click();

    // Enter invalid 10-digit Egyptian mobile in PhoneInput
    const phoneInput = quickAddDialog.locator("input[type='tel']");
    await phoneInput.fill("101234567");
    await quickAddDialog.getByRole("button", { name: "Save Employee" }).click();
    await expect(quickAddDialog).toContainText(/11 digits/i);

    // Enter invalid prefix 019 in PhoneInput
    await phoneInput.fill("1912345678");
    await quickAddDialog.getByRole("button", { name: "Save Employee" }).click();
    await expect(quickAddDialog).toContainText(/010, 011, 012, and 015/i);

    // Enter valid 11-digit Egyptian mobile 01099887766
    await phoneInput.fill("1099887766");
    await quickAddDialog.getByRole("button", { name: "Save Employee" }).click();

    await page.waitForURL("**/hrms/employees/*", { timeout: 25_000 });
    await page.waitForLoadState("networkidle");
    const emp1Id = page.url().split("/").pop()!;

    // Verify trimmed Arabic name & +20 normalized phone persisted across reload
    await page.reload({ waitUntil: "networkidle" });
    await expect(page.locator("body")).toContainText(QG_EMP_1_NAME_TRIM);
    await expect(page.locator("body")).toContainText("+201099887766");
    await expect(page.locator("body")).toContainText(QG_EMP_1_EMAIL);
    await expect(page.locator("body")).toContainText("QG Child Department");

    // 3. Partial Update (Edit phone to Egyptian landline + change dept -> preserves email & Active)
    await page.getByRole("button", { name: /Edit Profile/i }).click();
    const editDialog = page.getByRole("dialog");
    await expect(editDialog).toBeVisible();
    await editDialog.locator("#edit-phone").fill("223456789");
    await editDialog.getByRole("button", { name: /Save Changes/i }).click();
    await expect(editDialog).not.toBeVisible({ timeout: 15_000 });
    await page.reload({ waitUntil: "networkidle" });
    await expect(page.locator("body")).toContainText("+20223456789");
    await expect(page.locator("body")).toContainText(QG_EMP_1_EMAIL);
    await expect(page.locator("body")).toContainText("Active");

    // 4. Verify ALL 8 Employee Profile Tabs render cleanly with ZERO raw translation keys
    const tabIds = [
      "overview",
      "employment",
      "history",
      "contracts",
      "personal",
      "documents",
      "leaves",
      "compensation",
    ];
    for (const tabId of tabIds) {
      const tabBtn = page.locator(`#tab-${tabId}`);
      await expect(tabBtn).toBeVisible();
      await tabBtn.click();
      await page.waitForTimeout(300);
      const bodyText = await page.locator("body").innerText();
      expect(bodyText).not.toMatch(
        /staffMember\.(profile|contracts|personal|documents|compensation|components|leavesSection)\./,
      );
    }

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "01-employee-profile-8tabs-light-en.png"),
      fullPage: true,
    });

    // 5. Scenario C — Future Hire Candidate Acceptance & Conversion -> PendingStart -> Active
    const futureHire = futureDateStr(7);
    const todayIso = futureDateStr(0);

    const candCreate = await page.request.post(`${BACKEND_URL}/api/v1/Candidates`, {
      headers: authHeaders(auth.token, auth.csrfToken),
      data: {
        fullName: QG_CAND_FUTURE_NAME,
        email: QG_CAND_FUTURE_EMAIL,
        phone: "01122334455",
        intendedBranchId: branch.id,
        intendedDepartmentId: rootDeptId,
        applicationDate: new Date().toISOString(),
        source: "Direct",
      },
    });
    expect([200, 201]).toContain(candCreate.status());
    const candJson = await candCreate.json();
    const futureCandId = candJson.id ?? candJson;

    // Move New -> Screening -> InterviewScheduled -> Interviewed -> Accepted
    for (const status of ["Screening", "InterviewScheduled", "Interviewed", "Accepted"]) {
      const stRes = await page.request.patch(
        `${BACKEND_URL}/api/v1/Candidates/${futureCandId}/status`,
        {
          headers: authHeaders(auth.token, auth.csrfToken),
          data: { status, decisionReason: `Transition to ${status}` },
        },
      );
      expect(stRes.status(), `Failed transitioning candidate to ${status}`).toBe(200);
    }

    // Convert Accepted Candidate with Future Hire Date
    const convRes = await page.request.post(
      `${BACKEND_URL}/api/v1/Candidates/${futureCandId}/convert`,
      {
        headers: authHeaders(auth.token, auth.csrfToken),
        data: {
          homeBranchId: branch.id,
          primaryDepartmentId: rootDeptId,
          hireDate: `${futureHire}T00:00:00Z`,
          isActive: true,
        },
      },
    );
    expect([200, 201]).toContain(convRes.status());
    const convBody = await convRes.json();
    const futureStaffId: string = convBody.staffMemberId ?? convBody.id ?? convBody;

    const futureStaffGet = await page.request.get(
      `${BACKEND_URL}/api/v1/staff-members/${futureStaffId}`,
      {
        headers: authHeaders(auth.token),
      },
    );
    expect(futureStaffGet.status()).toBe(200);
    const futureStaffObj = await futureStaffGet.json();
    expect(futureStaffObj.status).toBe("PendingStart");

    // Verify NOT returned when filtering Active employees
    const activeFilterRes = await page.request.get(
      `${BACKEND_URL}/api/v1/staff-members?status=Active&search=${encodeURIComponent(QG_CAND_FUTURE_NAME)}`,
      { headers: authHeaders(auth.token) },
    );
    expect(activeFilterRes.status()).toBe(200);
    const activeFilterJson = await activeFilterRes.json();
    expect((activeFilterJson.items ?? []).length).toBe(0);

    // Update Hire Date to today -> existing lifecycle computation transitions PendingStart -> Active
    const activateUpdate = await page.request.put(
      `${BACKEND_URL}/api/v1/staff-members/${futureStaffId}`,
      {
        headers: authHeaders(auth.token, auth.csrfToken),
        data: {
          fullName: QG_CAND_FUTURE_NAME,
          email: QG_CAND_FUTURE_EMAIL,
          homeBranchId: branch.id,
          primaryDepartmentId: rootDeptId,
          hireDate: `${todayIso}T00:00:00Z`,
          isActive: true,
        },
      },
    );
    expect([200, 204]).toContain(activateUpdate.status());
    const activatedGet = await page.request.get(
      `${BACKEND_URL}/api/v1/staff-members/${futureStaffId}`,
      {
        headers: authHeaders(auth.token),
      },
    );
    expect((await activatedGet.json()).status).toBe("Active");

    // Also update email/cleanup prep check
    expect(emp1Id).toBeTruthy();
    expect(pageErrors).toEqual([]);
    expect(server5xx).toEqual([]);
  });

  test("Gate 2: Field Validation Boundaries (Phone Prefixes/International, Egyptian National ID, Duplicates, Non-Egyptian Bypass)", async ({
    page,
  }) => {
    await page.waitForTimeout(45_000);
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

    // Ensure two synthetic employees exist via API
    const createEmp = async (name: string, email: string, phone: string) => {
      const r = await page.request.post(`${BACKEND_URL}/api/v1/staff-members`, {
        headers: authHeaders(auth.token, auth.csrfToken),
        data: {
          fullName: name,
          email,
          phone,
          homeBranchId: branch.id,
          hireDate: "2026-01-01T00:00:00Z",
          isActive: true,
        },
      });
      expect([200, 201]).toContain(r.status());
      const j = await r.json();
      return (j.id ?? j) as string;
    };

    const empAId = await createEmp(QG_EMP_1_NAME_TRIM, QG_EMP_1_EMAIL, "01012345678");
    const empBId = await createEmp(QG_EMP_2_NAME, QG_EMP_2_EMAIL, "+966501234567");

    // Test invalid Egyptian mobile numbers on backend API -> 400
    for (const badPhone of [
      "0101234567",
      "010123456789",
      "01912345678",
      "01312345678",
      "010abc45678",
      "   ",
    ]) {
      const badRes = await page.request.put(`${BACKEND_URL}/api/v1/staff-members/${empAId}`, {
        headers: authHeaders(auth.token, auth.csrfToken),
        data: {
          fullName: QG_EMP_1_NAME_TRIM,
          email: QG_EMP_1_EMAIL,
          phone: badPhone,
          homeBranchId: branch.id,
          hireDate: "2026-01-01T00:00:00Z",
          isActive: true,
        },
      });
      expect([400, 422], `Expected 400/422 for invalid phone "${badPhone}"`).toContain(
        badRes.status(),
      );
    }

    // Test all valid prefixes (010, 011, 012, 015) + landline + UK international -> 200 & normalized
    for (const [input, expected] of [
      ["01198765432", "+201198765432"],
      ["01234567890", "+201234567890"],
      ["01555551234", "+201555551234"],
      ["0223456789", "+20223456789"],
      ["+447911123456", "+447911123456"],
    ]) {
      const okRes = await page.request.put(`${BACKEND_URL}/api/v1/staff-members/${empAId}`, {
        headers: authHeaders(auth.token, auth.csrfToken),
        data: {
          fullName: QG_EMP_1_NAME_TRIM,
          email: QG_EMP_1_EMAIL,
          phone: input,
          homeBranchId: branch.id,
          hireDate: "2026-01-01T00:00:00Z",
          isActive: true,
        },
      });
      expect([200, 204]).toContain(okRes.status());
      const getRes = await page.request.get(`${BACKEND_URL}/api/v1/staff-members/${empAId}`, {
        headers: authHeaders(auth.token),
      });
      expect((await getRes.json()).phone).toBe(expected);
    }

    // Test invalid Egyptian National IDs -> 400
    for (const badNid of [
      "19001010101234", // invalid century
      "49001010101234", // invalid century
      "29013010101234", // month 13
      "29002300101234", // Feb 30
      "29902290101234", // non-leap 1999
      "39901010101234", // future DOB
      "29001019901234", // invalid gov 99
      "2900101010123", // 13 digits
      "2900101010123A", // letter
    ]) {
      const badNidRes = await page.request.put(
        `${BACKEND_URL}/api/v1/staff-personal-records/staff/${empAId}`,
        {
          headers: authHeaders(auth.token, auth.csrfToken),
          data: { nationality: "Egyptian", nationalId: badNid },
        },
      );
      expect([400, 422], `Expected 400/422 for invalid NID ${badNid}`).toContain(
        badNidRes.status(),
      );
    }

    // Valid 14-digit Egyptian National ID on Emp A (preserves leading digits / zeros in DOB)
    const validNidRes = await page.request.put(
      `${BACKEND_URL}/api/v1/staff-personal-records/staff/${empAId}`,
      {
        headers: authHeaders(auth.token, auth.csrfToken),
        data: {
          nationality: "Egyptian",
          nationalId: "29001010101234",
          dateOfBirth: "1990-01-01T00:00:00Z",
          gender: "Male",
          maritalStatus: "Married",
          militaryStatus: "Completed",
          dependentsCount: 1,
          emergencyContactPhone: "01022223333",
        },
      },
    );
    expect(validNidRes.status()).toBe(200);
    const prObj = await validNidRes.json();
    // Sensitive National ID MUST be masked in API response
    expect(prObj.nationalId).toBe("**********1234");
    expect(prObj.emergencyContactPhone).toBe("+201022223333");

    // Duplicate National ID within same tenant on Emp B MUST fail (400/409/422)
    const dupNidRes = await page.request.put(
      `${BACKEND_URL}/api/v1/staff-personal-records/staff/${empBId}`,
      {
        headers: authHeaders(auth.token, auth.csrfToken),
        data: { nationality: "Egyptian", nationalId: "29001010101234" },
      },
    );
    expect([400, 409, 422]).toContain(dupNidRes.status());

    // Non-Egyptian nationality bypasses 14-digit rule and masks in response
    const ukRes = await page.request.put(
      `${BACKEND_URL}/api/v1/staff-personal-records/staff/${empBId}`,
      {
        headers: authHeaders(auth.token, auth.csrfToken),
        data: { nationality: "British", nationalId: "UK-PP-998877" },
      },
    );
    expect(ukRes.status()).toBe(200);
    expect((await ukRes.json()).nationalId).toMatch(/8877$/);

    // Personal tab UI check — error surface for invalid NID
    await loginUi(page, "ahly.admin@scripe-dev.local", "P@ssw0rd", "en", "light");
    await page.goto(`${FRONTEND_URL}/hrms/employees/${empAId}`);
    await page.waitForLoadState("networkidle");
    await page.locator("#tab-personal").click();
    await page.getByRole("button", { name: /Edit Personal Details/i }).click();
    const persDialog = page.getByRole("dialog");
    await expect(persDialog).toBeVisible();
    await persDialog.locator("#pers-nid").fill("29001019901234");
    await persDialog.getByRole("button", { name: /Save Personal Details/i }).click();
    await expect(persDialog).toContainText(/governorate/i);
  });

  test("Gate 3: Compensation (Monthly/Daily/Hourly + Components), Attendance & Leaves, and Egyptian Statutory Payroll (Finalize + Payment Ref)", async ({
    page,
  }) => {
    // Allow sliding rate-limit window (100 req/min) to recover cleanly between heavy suites
    await page.waitForTimeout(35_000);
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

    const createEmp = async (name: string, email: string) => {
      const r = await page.request.post(`${BACKEND_URL}/api/v1/staff-members`, {
        headers: authHeaders(auth.token, auth.csrfToken),
        data: {
          fullName: name,
          email,
          phone: "01055566677",
          homeBranchId: branch.id,
          hireDate: "2026-01-01T00:00:00Z",
          isActive: true,
        },
      });
      expect([200, 201]).toContain(r.status());
      const j = await r.json();
      return (j.id ?? j) as string;
    };

    const empMonthlyId = await createEmp(QG_EMP_1_NAME_TRIM, QG_EMP_1_EMAIL);
    const empDailyId = await createEmp(QG_EMP_2_NAME, QG_EMP_2_EMAIL);

    // Give EmpMonthly a valid National ID (for payroll clear status)
    await page.request.put(`${BACKEND_URL}/api/v1/staff-personal-records/staff/${empMonthlyId}`, {
      headers: authHeaders(auth.token, auth.csrfToken),
      data: {
        nationality: "Egyptian",
        nationalId: "29205050101234",
        socialInsuranceNumber: "SI-2027-001",
      },
    });

    // Negative compensation rate -> 400/422
    const badCompRes = await page.request.post(`${BACKEND_URL}/api/v1/compensation`, {
      headers: authHeaders(auth.token, auth.csrfToken),
      data: {
        staffMemberId: empMonthlyId,
        wageBasis: "Monthly",
        baseRate: -500,
        currency: "EGP",
        effectiveFrom: "2027-01-01",
      },
    });
    expect([400, 422]).toContain(badCompRes.status());

    // Register Monthly (10000 EGP) + verify overlap rejection + Daily (500 EGP, NOT normalized to monthly)
    const compMonthlyRes = await page.request.post(`${BACKEND_URL}/api/v1/compensation`, {
      headers: authHeaders(auth.token, auth.csrfToken),
      data: {
        staffMemberId: empMonthlyId,
        wageBasis: "Monthly",
        baseRate: 10000,
        currency: "EGP",
        effectiveFrom: "2027-01-01",
        effectiveTo: "2027-12-31",
        changeReason: "2027 Baseline Salary",
      },
    });
    expect([200, 201]).toContain(compMonthlyRes.status());

    const compOverlapRes = await page.request.post(`${BACKEND_URL}/api/v1/compensation`, {
      headers: authHeaders(auth.token, auth.csrfToken),
      data: {
        staffMemberId: empMonthlyId,
        wageBasis: "Monthly",
        baseRate: 11000,
        currency: "EGP",
        effectiveFrom: "2027-01-15",
        effectiveTo: "2027-06-30",
        changeReason: "Overlapping Salary",
      },
    });
    expect([400, 409, 422]).toContain(compOverlapRes.status());

    const compDailyRes = await page.request.post(`${BACKEND_URL}/api/v1/compensation`, {
      headers: authHeaders(auth.token, auth.csrfToken),
      data: {
        staffMemberId: empDailyId,
        wageBasis: "Daily",
        baseRate: 500,
        currency: "EGP",
        effectiveFrom: "2027-01-01",
        effectiveTo: "2027-01-31",
        changeReason: "Daily Contractor Rate",
      },
    });
    expect([200, 201]).toContain(compDailyRes.status());

    const dailyCheckRes = await page.request.get(
      `${BACKEND_URL}/api/v1/compensation/staff/${empDailyId}?asOfDate=2027-01-15`,
      { headers: authHeaders(auth.token) },
    );
    expect(dailyCheckRes.status()).toBe(200);
    const dailySummary = await dailyCheckRes.json();
    expect(dailySummary.activeRate.wageBasis).toBe("Daily");
    expect(dailySummary.activeRate.baseRate).toBe(500);

    // Also test Hourly wage basis (150 EGP) in non-overlapping future window -> NOT normalized
    const compHourlyRes = await page.request.post(`${BACKEND_URL}/api/v1/compensation`, {
      headers: authHeaders(auth.token, auth.csrfToken),
      data: {
        staffMemberId: empDailyId,
        wageBasis: "Hourly",
        baseRate: 150,
        currency: "EGP",
        effectiveFrom: "2027-02-01",
        changeReason: "Hourly Part-Time Revision",
      },
    });
    expect([200, 201]).toContain(compHourlyRes.status());
    const hourlyCheckRes = await page.request.get(
      `${BACKEND_URL}/api/v1/compensation/staff/${empDailyId}?asOfDate=2027-02-15`,
      { headers: authHeaders(auth.token) },
    );
    expect(hourlyCheckRes.status()).toBe(200);
    const hourlySummary = await hourlyCheckRes.json();
    expect(hourlySummary.activeRate.wageBasis).toBe("Hourly");
    expect(hourlySummary.activeRate.baseRate).toBe(150);

    // Remuneration Components on empMonthlyId: Allowance 1500 + Bonus 2000 + Commission 1000 + Deduction 300
    for (const comp of [
      {
        category: "Allowance",
        frequency: "MonthlyRecurring",
        title: "Housing Allowance",
        amount: 1500,
        isTaxable: true,
        isSubjectToSocialInsurance: true,
      },
      {
        category: "Bonus",
        frequency: "OneTime",
        title: "Performance Bonus",
        amount: 2000,
        isTaxable: true,
        isSubjectToSocialInsurance: false,
      },
      {
        category: "Commission",
        frequency: "OneTime",
        title: "Sales Commission",
        amount: 1000,
        isTaxable: true,
        isSubjectToSocialInsurance: false,
      },
      {
        category: "Deduction",
        frequency: "OneTime",
        title: "Equipment Recovery",
        amount: 300,
        isTaxable: false,
        isSubjectToSocialInsurance: false,
      },
    ]) {
      const cRes = await page.request.post(`${BACKEND_URL}/api/v1/compensation-components`, {
        headers: authHeaders(auth.token, auth.csrfToken),
        data: {
          staffMemberId: empMonthlyId,
          currency: "EGP",
          effectiveFrom: "2027-01-01",
          effectiveTo: "2027-01-31",
          ...comp,
        },
      });
      expect([200, 201]).toContain(cRes.status());
    }

    // Attendance: CSV Import + Manual Punch + Reject empty correction reason + Period Report
    const empDailyDetailRes = await page.request.get(
      `${BACKEND_URL}/api/v1/staff-members/${empDailyId}`,
      {
        headers: authHeaders(auth.token),
      },
    );
    expect(empDailyDetailRes.status()).toBe(200);
    const empDailyCode: string = (await empDailyDetailRes.json()).employeeCode;
    expect(empDailyCode).toBeTruthy();

    const importRes = await page.request.post(`${BACKEND_URL}/api/v1/attendance-records/import`, {
      headers: authHeaders(auth.token, auth.csrfToken),
      data: {
        csvContent: `EmployeeCode,Date,CheckInTime,CheckOutTime,Timezone\n${empDailyCode},2027-01-03,07:00:00,17:00:00,UTC`,
        defaultTimezone: "UTC",
        overwriteExistingNonCorrected: true,
      },
    });
    expect([200, 201]).toContain(importRes.status());
    const importResult = await importRes.json();
    expect(importResult.createdCount).toBe(1);

    const attListRes = await page.request.get(
      `${BACKEND_URL}/api/v1/attendance-records?startDate=2027-01-03&endDate=2027-01-03`,
      { headers: authHeaders(auth.token) },
    );
    expect(attListRes.status()).toBe(200);
    const attRows = await attListRes.json();
    const punchRow = attRows.find(
      (r: { employeeCode?: string }) => r.employeeCode === empDailyCode,
    );
    expect(punchRow).toBeTruthy();
    const punchId: string = punchRow.id;
    const empDailyRawGuid: string = punchRow.staffMemberId;

    // Also create a second punch via manual endpoint on 2027-01-04
    const punchRes = await page.request.post(`${BACKEND_URL}/api/v1/attendance-records`, {
      headers: authHeaders(auth.token, auth.csrfToken),
      data: {
        staffMemberId: empDailyRawGuid,
        date: "2027-01-04",
        checkInTime: "2027-01-04T08:00:00Z",
        checkOutTime: "2027-01-04T16:00:00Z",
        timezone: "UTC",
        notes: "QG Manual Attendance Punch",
      },
    });
    expect([200, 201]).toContain(punchRes.status());

    // Empty correction reason MUST fail -> 400/422
    const badCorrRes = await page.request.post(
      `${BACKEND_URL}/api/v1/attendance-records/${punchId}/corrections`,
      {
        headers: authHeaders(auth.token, auth.csrfToken),
        data: { newCheckInTime: "2027-01-03T07:15:00Z", reason: "" },
      },
    );
    expect([400, 422]).toContain(badCorrRes.status());

    // Valid correction reason -> 200/204
    const goodCorrRes = await page.request.post(
      `${BACKEND_URL}/api/v1/attendance-records/${punchId}/corrections`,
      {
        headers: authHeaders(auth.token, auth.csrfToken),
        data: {
          newCheckInTime: "2027-01-03T07:15:00Z",
          newCheckOutTime: "2027-01-03T17:15:00Z",
          reason: "Supervisor confirmed badge scan delay",
        },
      },
    );
    expect([200, 204]).toContain(goodCorrRes.status());

    const attReportRes = await page.request.get(
      `${BACKEND_URL}/api/v1/attendance-records/reports/summary?startDate=2027-01-01&endDate=2027-01-31`,
      { headers: authHeaders(auth.token) },
    );
    expect(attReportRes.status()).toBe(200);

    // Leave Balance + Working Days + Overlap Rejection + Approval Deduction
    const leaveTypesRes = await page.request.get(`${BACKEND_URL}/api/v1/leave-types`, {
      headers: authHeaders(auth.token),
    });
    expect(leaveTypesRes.status()).toBe(200);
    const leaveTypes = await leaveTypesRes.json();
    const annualLeaveType = leaveTypes[0];
    expect(annualLeaveType).toBeTruthy();

    const setBalRes = await page.request.post(
      `${BACKEND_URL}/api/v1/leave-balances/staff/${empMonthlyId}/opening?year=2027`,
      {
        headers: authHeaders(auth.token, auth.csrfToken),
        data: { openingBalanceDays: 21, reason: "2027 QG Opening Balance" },
      },
    );
    expect([200, 201]).toContain(setBalRes.status());

    const calcDaysRes = await page.request.post(
      `${BACKEND_URL}/api/v1/leave-requests/calculate-working-days`,
      {
        headers: authHeaders(auth.token, auth.csrfToken),
        data: { staffMemberId: empMonthlyId, startDate: "2027-02-07", endDate: "2027-02-09" },
      },
    );
    expect(calcDaysRes.status()).toBe(200);
    const calcDaysJson = await calcDaysRes.json();
    expect(calcDaysJson.totalCalendarDays).toBe(3);
    const chargeableDays = calcDaysJson.workingDaysCount ?? calcDaysJson.totalChargeableDays ?? 0;
    const expectedLeaveDays =
      calcDaysJson.hasScheduleAssigned && chargeableDays > 0
        ? chargeableDays
        : calcDaysJson.totalCalendarDays;
    expect(expectedLeaveDays).toBeGreaterThan(0);

    const req1Res = await page.request.post(`${BACKEND_URL}/api/v1/leave-requests`, {
      headers: authHeaders(auth.token, auth.csrfToken),
      data: {
        staffMemberId: empMonthlyId,
        leaveTypeId: annualLeaveType.id,
        startDate: "2027-02-07",
        endDate: "2027-02-09",
        totalDays: expectedLeaveDays,
        reason: "QG Annual Leave Request",
      },
    });
    expect([200, 201]).toContain(req1Res.status());
    const leaveReqId: string = (await req1Res.json()).id;

    // Overlapping leave request MUST be rejected
    const overlapLeaveRes = await page.request.post(`${BACKEND_URL}/api/v1/leave-requests`, {
      headers: authHeaders(auth.token, auth.csrfToken),
      data: {
        staffMemberId: empMonthlyId,
        leaveTypeId: annualLeaveType.id,
        startDate: "2027-02-08",
        endDate: "2027-02-10",
        reason: "Overlapping Leave",
      },
    });
    expect([400, 409, 422]).toContain(overlapLeaveRes.status());

    // Unscheduled leave approval without confirmedTotalDays MUST fail -> 400/422 (ScheduleReviewRequired)
    const unconfirmedApproveRes = await page.request.post(
      `${BACKEND_URL}/api/v1/leave-requests/${leaveReqId}/approve`,
      {
        headers: authHeaders(auth.token, auth.csrfToken),
        data: { decisionReason: "Missing confirmedTotalDays" },
      },
    );
    expect([400, 422]).toContain(unconfirmedApproveRes.status());

    // Operator explicit confirmation with confirmedTotalDays succeeds -> 200
    const approveLeaveRes = await page.request.post(
      `${BACKEND_URL}/api/v1/leave-requests/${leaveReqId}/approve`,
      {
        headers: authHeaders(auth.token, auth.csrfToken),
        data: { decisionReason: "Approved for coverage", confirmedTotalDays: expectedLeaveDays },
      },
    );
    const approveErrText = approveLeaveRes.ok() ? "" : await approveLeaveRes.text();
    expect([200, 204], `Approve returned ${approveLeaveRes.status()}: ${approveErrText}`).toContain(
      approveLeaveRes.status(),
    );

    const balAfterRes = await page.request.get(
      `${BACKEND_URL}/api/v1/leave-balances/staff/${empMonthlyId}?year=2027`,
      { headers: authHeaders(auth.token) },
    );
    const balAfter = await balAfterRes.json();
    expect(balAfter.usedDays).toBe(expectedLeaveDays);
    expect(balAfter.remainingDays).toBe(21 - expectedLeaveDays);

    // Payroll: Period -> Generate Draft Run -> Statutory Check -> Finalize -> Recalc Immutability -> Payment Ref
    const periodRes = await page.request.post(`${BACKEND_URL}/api/v1/payroll-periods`, {
      headers: authHeaders(auth.token, auth.csrfToken),
      data: {
        year: 2027,
        month: 1,
        name: QG_PERIOD_NAME,
        startDate: "2027-01-01",
        endDate: "2027-01-31",
      },
    });
    expect([200, 201]).toContain(periodRes.status());
    const periodBody = await periodRes.json();
    const periodId: string = typeof periodBody === "string" ? periodBody : periodBody.id;

    const runRes = await page.request.post(`${BACKEND_URL}/api/v1/payroll-runs`, {
      headers: authHeaders(auth.token, auth.csrfToken),
      data: { payrollPeriodId: periodId, notes: QG_RUN_TITLE },
    });
    expect([200, 201]).toContain(runRes.status());
    const runBody = await runRes.json();
    const runId: string = typeof runBody === "string" ? runBody : runBody.id;

    const runDetailRes = await page.request.get(`${BACKEND_URL}/api/v1/payroll-runs/${runId}`, {
      headers: authHeaders(auth.token),
    });
    expect(runDetailRes.status()).toBe(200);
    const runDetail = await runDetailRes.json();
    const empRow = runDetail.employees.find((e: { employeeName?: string; staffName?: string }) =>
      (e.employeeName ?? e.staffName ?? "").includes("مُحَمَّد"),
    );
    expect(empRow).toBeTruthy();
    const empDailyRow = runDetail.employees.find(
      (e: { employeeName?: string; staffName?: string }) =>
        (e.employeeName ?? e.staffName ?? "").includes("QG Second"),
    );
    expect(empDailyRow).toBeTruthy();
    expect(empDailyRow.wageBasis).toBe("Daily");
    expect(empDailyRow.grossEarnings).toBe(1000);

    // Base 10000 + Allowance 1500 + Bonus 2000 + Commission 1000 = 14500 gross
    expect(empRow.grossEarnings).toBe(14500);
    // Employer SI must not reduce employee net pay; Employee statutory withholdings > 0
    expect(empRow.employeeStatutoryWithholdings).toBeGreaterThan(0);
    expect(empRow.employerStatutoryContributions).toBeGreaterThan(0);

    // Payslip check (11% employee SI, 18.75% employer SI, Martyrs Fund 0.05% = 7.25)
    const payslipRes = await page.request.get(
      `${BACKEND_URL}/api/v1/payroll-runs/${runId}/employees/${empRow.id}/payslip`,
      { headers: authHeaders(auth.token) },
    );
    expect(payslipRes.status()).toBe(200);
    const payslip = await payslipRes.json();
    expect(payslip.grossEarnings).toBe(14500);
    expect(payslip.martyrsFund).toBeCloseTo(7.25, 2);
    expect(payslip.employerSocialInsurance).toBeGreaterThan(0);
    expect(payslip.employeeSocialInsurance).toBeGreaterThan(0);
    expect(payslip.incomeTaxWithholding).toBeGreaterThan(0);

    // Finalize run (with forceOverrideReviewAlerts: true in case daily employee lacks punch/NID review flag)
    const finRes = await page.request.post(`${BACKEND_URL}/api/v1/payroll-runs/${runId}/finalize`, {
      headers: authHeaders(auth.token, auth.csrfToken),
      data: { notes: "Approved for QG", forceOverrideReviewAlerts: true },
    });
    expect(finRes.status()).toBe(200);
    const finalizedRun = await finRes.json();
    expect(finalizedRun.status).toBe("Finalized");

    // Recalculate AFTER finalization MUST be rejected (immutable!)
    const recalcFinRes = await page.request.post(
      `${BACKEND_URL}/api/v1/payroll-runs/${runId}/recalculate`,
      {
        headers: authHeaders(auth.token, auth.csrfToken),
        data: { notes: "Illegal tamper after seal" },
      },
    );
    expect([400, 409, 422]).toContain(recalcFinRes.status());

    // Record Payment Reference
    const payRefRes = await page.request.post(
      `${BACKEND_URL}/api/v1/payroll-runs/${runId}/payment-reference`,
      {
        headers: authHeaders(auth.token, auth.csrfToken),
        data: {
          referenceNumber: "BANK-REF-2027-01",
          paymentMethod: "BankTransfer",
          notes: "CIB batch",
        },
      },
    );
    expect(payRefRes.status()).toBe(200);

    // Verify Payroll UI renders finalized run, breakdown & payslip modal cleanly
    await loginUi(page, "ahly.admin@scripe-dev.local", "P@ssw0rd", "en", "light");
    await page.goto(`${FRONTEND_URL}/hrms/payroll`);
    await page.waitForLoadState("networkidle");
    await expect(page.locator("body")).toContainText(QG_PERIOD_NAME);
    await expect(page.locator("body")).toContainText("Finalized");
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "02-payroll-finalized-light-en.png"),
      fullPage: true,
    });
  });

  test("Gate 4: Cross-Tenant Isolation (Desert Falcons -> Al-Ahly), Restricted PBAC (Pitch Mgr), Multi-Viewport Responsive (8 widths), and AR RTL Dark Mode", async ({
    page,
  }) => {
    // Allow sliding rate-limit window (100 req/min) to recover before multi-route viewport sweep
    await page.waitForTimeout(35_000);
    const ahlyAuth = await apiLogin(page, "ahly.admin@scripe-dev.local", "P@ssw0rd");
    const falconAuth = await apiLogin(page, "falcon.admin@scripe-dev.local", "P@ssw0rd");
    const pitchAuth = await apiLogin(page, "ahly.pitch_mgr@scripe-dev.local", "P@ssw0rd");

    // Pick first real Al-Ahly employee (EMP-000001) & Al-Ahly department
    const ahlyStaffRes = await page.request.get(
      `${BACKEND_URL}/api/v1/staff-members?page=1&pageSize=5`,
      {
        headers: authHeaders(ahlyAuth.token),
      },
    );
    const ahlyStaff = (await ahlyStaffRes.json()).items[0];
    expect(ahlyStaff).toBeTruthy();

    const ahlyDeptsRes = await page.request.get(
      `${BACKEND_URL}/api/v1/Departments?page=1&pageSize=10`,
      {
        headers: authHeaders(ahlyAuth.token),
      },
    );
    const ahlyDept = (await ahlyDeptsRes.json()).items[0];
    expect(ahlyDept).toBeTruthy();

    // 1. Cross-Tenant Isolation: Desert Falcons Admin MUST NOT read or mutate Al-Ahly resources
    for (const [method, url] of [
      ["GET", `${BACKEND_URL}/api/v1/staff-members/${ahlyStaff.id}`],
      ["GET", `${BACKEND_URL}/api/v1/staff-personal-records/staff/${ahlyStaff.id}`],
      ["GET", `${BACKEND_URL}/api/v1/compensation/staff/${ahlyStaff.id}`],
      ["GET", `${BACKEND_URL}/api/v1/Departments/${ahlyDept.id}`],
      ["DELETE", `${BACKEND_URL}/api/v1/staff-members/${ahlyStaff.id}`],
    ] as const) {
      const res = await page.request.fetch(url, {
        method,
        headers: authHeaders(falconAuth.token, falconAuth.csrfToken),
      });
      expect([403, 404], `Cross-tenant ${method} ${url} leaked status ${res.status()}`).toContain(
        res.status(),
      );
    }

    // 2. Restricted PBAC: Pitch Manager MUST NOT create Payroll Periods or Employees
    const pitchPayrollRes = await page.request.post(`${BACKEND_URL}/api/v1/payroll-periods`, {
      headers: authHeaders(pitchAuth.token, pitchAuth.csrfToken),
      data: {
        year: 2028,
        month: 1,
        name: "Unauthorized Period",
        startDate: "2028-01-01",
        endDate: "2028-01-31",
      },
    });
    expect(pitchPayrollRes.status()).toBe(403);

    // 3. Responsive Viewports + Light/Dark + AR RTL Overflow Checks across HRMS views
    await loginUi(page, "ahly.admin@scripe-dev.local", "P@ssw0rd", "ar", "dark");

    const routesToCheck = [
      "/hrms",
      "/hrms/employees",
      "/hrms/attendance",
      "/hrms/leaves",
      "/hrms/payroll",
      "/organization/departments",
    ];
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

    // Check RTL document dir on first HRMS page
    await page.goto(`${FRONTEND_URL}/hrms/employees`);
    await page.waitForLoadState("networkidle");
    await expect.poll(() => page.evaluate(() => document.documentElement.dir)).toBe("rtl");

    for (const vp of [viewports[0], viewports[2], viewports[3], viewports[6]]) {
      await page.setViewportSize(vp);
      for (const route of routesToCheck) {
        await page.goto(`${FRONTEND_URL}${route}`);
        await page.waitForLoadState("networkidle");
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth + 2,
        );
        expect(overflow, `Horizontal overflow at ${vp.width}px on ${route} (AR RTL)`).toBe(false);
      }
    }

    // Check all remaining 4 viewports on core HRMS workspace
    for (const vp of [viewports[1], viewports[4], viewports[5], viewports[7]]) {
      await page.setViewportSize(vp);
      await page.goto(`${FRONTEND_URL}/hrms`);
      await page.waitForLoadState("networkidle");
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 2,
      );
      expect(overflow, `Horizontal overflow at ${vp.width}px on /hrms`).toBe(false);
    }

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${FRONTEND_URL}/hrms/attendance`);
    await page.waitForLoadState("networkidle");
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "03-attendance-ar-rtl-dark.png"),
      fullPage: true,
    });
  });
});
