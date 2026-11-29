import { test, expect, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const FRONTEND_URL = "http://localhost:3000";
const BACKEND_URL = "http://localhost:5035";
const TENANT_ID = "944caec0-f3fd-454c-878a-da833a3c7c6c";
const BRANCH_ID = "897396cb-fc93-4446-ad7b-dfdef3390460";
const REAL_DEPT_CODE = "DEPT-FTEA";
const REAL_DEPT_NAME_EN = "First Team & Elite Academy";
const REAL_DEPT_NAME_AR = "الفريق الأول والأكاديمية النخبوية";
const BRANCH_NAME = "Gezira Main Campus";

const SYNTH_DEPT_CODE = "DEPT-E2E-TMP";
const SYNTH_DEPT_NAME_EN = "E2E Tactical Operations";
const SYNTH_DEPT_NAME_EN_UPDATED = "E2E Tactical Ops Updated";
const SYNTH_DEPT_NAME_AR = "عمليات تكتيكية";
const SYNTH_EMP_NAME = "E2E Test Runner";
const SYNTH_EMP_EMAIL = "e2e.runner@scripe-dev.local";

const SCREENSHOT_DIR =
  process.env.PLAYWRIGHT_SCREENSHOT_DIR ??
  path.join(process.cwd(), "test-results", "e2e-screenshots");
const PSQL_PATH = process.env.PSQL_PATH ?? "psql";
const PG_HOST = process.env.PGHOST ?? "localhost";
const PG_USER = process.env.PGUSER ?? "postgres";
const PG_DATABASE = process.env.PGDATABASE ?? "SCRIPE_UAT";

function runPsqlIfConfigured(sql: string): void {
  if (!process.env.PGPASSWORD || process.env.E2E_DB_HARD_CLEANUP !== "1") {
    return;
  }
  execFileSync(
    PSQL_PATH,
    ["-h", PG_HOST, "-U", PG_USER, "-d", PG_DATABASE, "-t", "-A", "-c", sql],
    {
      env: process.env,
      encoding: "utf8",
    }
  );
}

function cleanupSyntheticUatRows(): void {
  const sql = `
    DELETE FROM hrms.employment_lifecycle_changes
    WHERE tenant_id = '${TENANT_ID}'
      AND staff_member_id IN (
        SELECT id FROM hrms.staff_members
        WHERE tenant_id = '${TENANT_ID}' AND full_name = '${SYNTH_EMP_NAME}'
      );

    DELETE FROM hrms.additional_department_assignments
    WHERE tenant_id = '${TENANT_ID}'
      AND staff_member_id IN (
        SELECT id FROM hrms.staff_members
        WHERE tenant_id = '${TENANT_ID}' AND full_name = '${SYNTH_EMP_NAME}'
      );

    DELETE FROM hrms.staff_members
    WHERE tenant_id = '${TENANT_ID}' AND full_name = '${SYNTH_EMP_NAME}';

    DELETE FROM organizationcore.departments
    WHERE tenant_id = '${TENANT_ID}' AND code = '${SYNTH_DEPT_CODE}';

    DELETE FROM hrms.outbox_messages
    WHERE content LIKE '%${SYNTH_EMP_NAME}%' OR content LIKE '%${SYNTH_EMP_EMAIL}%';

    DELETE FROM organizationcore.outbox_messages
    WHERE content LIKE '%${SYNTH_DEPT_CODE}%';
  `;
  runPsqlIfConfigured(sql);
}

async function loginAs(
  page: Page,
  email: string,
  password: string,
  lang: "en" | "ar" = "en"
): Promise<void> {
  await page.context().clearCookies();
  await page.goto(`${FRONTEND_URL}/login`);
  await page.waitForLoadState("domcontentloaded");
  await page.evaluate((targetLang) => {
    localStorage.clear();
    sessionStorage.clear();
    localStorage.setItem("scr_lang", targetLang);
    localStorage.setItem("scr_pref_lang", targetLang);
    document.cookie = `scr_lang=${targetLang}; path=/; max-age=31536000; samesite=lax`;
  }, lang);
  await page.reload({ waitUntil: "domcontentloaded" });

  await page.locator("#identifier").fill(email);
  await page.locator("#password").fill(password);
  const submitBtn = page.locator("form button[type='submit']").first();
  await expect(submitBtn).toBeEnabled({ timeout: 10_000 });
  await submitBtn.click();

  await page.waitForURL((url) => !url.pathname.includes("/login"), { timeout: 30_000 });
  await page.waitForLoadState("networkidle");
}

function attachTelemetry(page: Page) {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const server5xx: string[] = [];
  const client4xx: string[] = [];

  page.on("console", (msg) => {
    if (msg.type() === "error") {
      consoleErrors.push(msg.text());
    }
  });
  page.on("pageerror", (err) => {
    pageErrors.push(err.message);
  });
  page.on("response", (res) => {
    if (res.status() >= 500 && res.url().startsWith(BACKEND_URL)) {
      server5xx.push(`${res.status()} ${res.request().method()} ${res.url()}`);
    } else if (res.status() >= 400 && res.url().startsWith(BACKEND_URL)) {
      client4xx.push(`${res.status()} ${res.request().method()} ${res.url()}`);
    }
  });

  return { consoleErrors, pageErrors, server5xx, client4xx };
}

test.describe("OrganizationCore Departments + HRMS Integration E2E", () => {
  test.describe.configure({ mode: "serial", timeout: 240_000 });

  test.beforeAll(() => {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
    cleanupSyntheticUatRows();
  });

  test.afterAll(() => {
    cleanupSyntheticUatRows();
  });

  test("Check 1-4: Admin Auth, Sidebar Navigation, Department CRUD, HRMS Integration, and Arabic RTL", async ({
    page,
  }) => {
    const telemetry = attachTelemetry(page);

    // ── CHECK 1: Auth, Menu & Navigation (EN) ────────────────────────────────
    await loginAs(page, "ahly.admin@scripe-dev.local", "P@ssw0rd", "en");

    // Verify Administration -> Organization -> Departments sidebar link
    const orgRootBtn = page.locator('button[aria-label="Organization"]').first();
    await expect(orgRootBtn).toBeVisible({ timeout: 15_000 });
    await orgRootBtn.click();

    const deptNavLink = page.locator('a[href="/organization/departments"]').first();
    await expect(deptNavLink).toBeVisible({ timeout: 10_000 });
    await expect(deptNavLink).toContainText("Departments");
    await deptNavLink.click();

    await page.waitForURL("**/organization/departments", { timeout: 15_000 });
    await page.waitForLoadState("networkidle");

    // Verify real seeded department
    const fteaRow = page.locator("tbody tr", { hasText: REAL_DEPT_CODE }).first();
    await expect(fteaRow).toBeVisible({ timeout: 15_000 });
    await expect(fteaRow).toContainText(REAL_DEPT_NAME_EN);
    await expect(fteaRow).toContainText(REAL_DEPT_NAME_AR);
    await expect(fteaRow).toContainText(BRANCH_NAME);

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "01-en-organization-departments.png"),
      fullPage: true,
    });

    // Check 1 telemetry gate: zero console errors, zero uncaught page errors, zero 5xx on initial navigation
    expect(telemetry.consoleErrors, `Check 1 console errors: ${telemetry.consoleErrors.join("; ")}`).toEqual([]);
    expect(telemetry.pageErrors, `Check 1 page errors: ${telemetry.pageErrors.join("; ")}`).toEqual([]);
    expect(telemetry.server5xx, `Check 1 5xx responses: ${telemetry.server5xx.join("; ")}`).toEqual([]);

    // ── CHECK 2: Department CRUD & Filters ───────────────────────────────────
    await page.getByRole("button", { name: "New Department" }).click();
    const formDialog = page.getByRole("dialog");
    await expect(formDialog).toBeVisible();

    await formDialog.locator("#dept-code").fill(SYNTH_DEPT_CODE);
    await formDialog.locator("#dept-name-en").fill(SYNTH_DEPT_NAME_EN);
    await formDialog.locator("#dept-name-ar").fill(SYNTH_DEPT_NAME_AR);

    // Select Branch: Gezira Main Campus
    await formDialog.getByRole("combobox").first().click();
    await page.getByRole("option", { name: new RegExp(BRANCH_NAME) }).click();

    const createResponsePromise = page.waitForResponse(
      (res) =>
        res.url().includes("/api/v1/Departments") && res.request().method() === "POST"
    );
    await formDialog.getByRole("button", { name: "Create Department" }).click();
    const createRes = await createResponsePromise;
    expect([200, 201]).toContain(createRes.status());

    await expect(formDialog).toBeHidden({ timeout: 10_000 });

    // Reload and confirm persistence
    await page.reload({ waitUntil: "networkidle" });
    const synthRow = page.locator("tbody tr", { hasText: SYNTH_DEPT_CODE }).first();
    await expect(synthRow).toBeVisible({ timeout: 15_000 });
    await expect(synthRow).toContainText(SYNTH_DEPT_NAME_EN);

    // Search filter
    const searchInput = page.getByPlaceholder("Search by code or name...");
    await searchInput.fill(SYNTH_DEPT_CODE);
    await expect(page.locator("tbody tr")).toHaveCount(1, { timeout: 10_000 });
    await expect(synthRow).toBeVisible();

    // Branch filter
    const filterBarSelects = page.locator("main, div").getByRole("combobox");
    await filterBarSelects.first().click();
    await page.getByRole("option", { name: BRANCH_NAME }).click();
    await expect(synthRow).toBeVisible();

    // Reset filters
    await page.getByRole("button", { name: "Reset Filters" }).click();
    await expect(fteaRow).toBeVisible({ timeout: 10_000 });
    await expect(synthRow).toBeVisible();

    // View Detail Dialog
    await page
      .getByRole("button", { name: `View Details: ${SYNTH_DEPT_NAME_EN}` })
      .click();
    const detailDialog = page.getByRole("dialog");
    await expect(detailDialog).toBeVisible();
    await expect(detailDialog).toContainText(SYNTH_DEPT_CODE);
    await expect(detailDialog).toContainText(SYNTH_DEPT_NAME_EN);
    await expect(detailDialog).toContainText(SYNTH_DEPT_NAME_AR);
    await expect(detailDialog).toContainText(BRANCH_NAME);
    await expect(detailDialog).toContainText("None (Root Department)");
    await expect(detailDialog).toContainText("Created:");

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "02-dept-detail-dialog.png"),
      fullPage: true,
    });

    // Edit Department from Detail Dialog
    await detailDialog.getByRole("button", { name: "Edit" }).click();
    const editDialog = page.getByRole("dialog");
    await expect(editDialog).toBeVisible();
    await editDialog.locator("#dept-name-en").fill(SYNTH_DEPT_NAME_EN_UPDATED);
    await editDialog
      .locator("#dept-description")
      .fill("Automated E2E verification department");

    const updateResPromise = page.waitForResponse(
      (res) =>
        res.url().includes("/api/v1/Departments/") && res.request().method() === "PUT"
    );
    await editDialog.getByRole("button", { name: "Save Changes" }).click();
    const updateRes = await updateResPromise;
    expect([200, 204]).toContain(updateRes.status());
    await expect(editDialog).toBeHidden({ timeout: 10_000 });

    await page.reload({ waitUntil: "networkidle" });
    const updatedRow = page.locator("tbody tr", { hasText: SYNTH_DEPT_CODE }).first();
    await expect(updatedRow).toContainText(SYNTH_DEPT_NAME_EN_UPDATED);

    // Toggle status to Inactive
    const statusPatchPromise = page.waitForResponse(
      (res) =>
        res.url().includes("/api/v1/Departments/") &&
        res.url().includes("/status") &&
        res.request().method() === "PATCH"
    );
    await page
      .getByRole("button", { name: `Deactivate: ${SYNTH_DEPT_NAME_EN_UPDATED}` })
      .click();
    const statusRes = await statusPatchPromise;
    expect([200, 204]).toContain(statusRes.status());
    await expect(updatedRow).toContainText("Inactive", { timeout: 10_000 });

    // Status filter: Inactive -> shows synthetic, hides active FTEA
    const statusFilterTrigger = page.getByRole("combobox").nth(1);
    await statusFilterTrigger.click();
    await page.getByRole("option", { name: "Inactive", exact: true }).click();
    await expect(updatedRow).toBeVisible({ timeout: 10_000 });
    await expect(fteaRow).toHaveCount(0);

    // Status filter: Active -> hides synthetic, shows FTEA
    await statusFilterTrigger.click();
    await page.getByRole("option", { name: "Active", exact: true }).click();
    await expect(fteaRow).toBeVisible({ timeout: 10_000 });
    await expect(updatedRow).toHaveCount(0);

    await page.getByRole("button", { name: "Reset Filters" }).click();

    // ── CHECK 3: HRMS Integration ────────────────────────────────────────────
    await page.goto(`${FRONTEND_URL}/hrms/employees`);
    await page.waitForLoadState("networkidle");

    // Verify Omar Khaled Hassan (EMP-000003) shows "Unassigned"
    const omarRow = page.locator("tbody tr", { hasText: "EMP-000003" }).first();
    await expect(omarRow).toBeVisible({ timeout: 15_000 });
    await expect(omarRow).toContainText("Omar Khaled Hassan");
    await expect(omarRow).toContainText("Unassigned");

    // Open Omar's Edit Profile just to verify options without saving
    await omarRow.click();
    await page.waitForURL("**/hrms/employees/*", { timeout: 15_000 });
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "Edit Profile" }).click();
    const omarEditDialog = page.getByRole("dialog");
    await expect(omarEditDialog).toBeVisible();
    // Primary Department select inside Edit Employee modal is the 2nd combobox (after Home Branch)
    await omarEditDialog.getByRole("combobox").nth(1).click();
    await expect(
      page.getByRole("option", { name: "None / Unassigned" })
    ).toBeVisible();
    await expect(
      page.getByRole("option", { name: new RegExp(REAL_DEPT_NAME_EN) })
    ).toBeVisible();
    // Close dropdown via Escape, then Cancel without saving
    await page.keyboard.press("Escape");
    await omarEditDialog.getByRole("button", { name: "Cancel" }).click();
    await expect(omarEditDialog).toBeHidden();

    // Return to Directory and test Quick Add Employee modal
    await page.getByRole("button", { name: "Back to Employees" }).click();
    await page.waitForURL("**/hrms/employees", { timeout: 15_000 });
    await page.waitForLoadState("networkidle");

    await page.getByRole("button", { name: "Add Employee" }).click();
    const quickAddDialog = page.getByRole("dialog");
    await expect(quickAddDialog).toBeVisible();

    // Primary Department must be disabled and show "Select branch first"
    const quickAddDeptTrigger = quickAddDialog.getByRole("combobox").nth(1);
    await expect(quickAddDeptTrigger).toBeDisabled();
    await expect(quickAddDeptTrigger).toContainText("Select branch first");

    // Select Home Branch: Gezira Main Campus
    await quickAddDialog.getByRole("combobox").first().click();
    await page.getByRole("option", { name: new RegExp(BRANCH_NAME) }).click();
    await expect(quickAddDeptTrigger).toBeEnabled({ timeout: 10_000 });

    // Open Primary Department dropdown -> active FTEA is present, Inactive synthetic dept is EXCLUDED
    await quickAddDeptTrigger.click();
    await expect(
      page.getByRole("option", { name: new RegExp(REAL_DEPT_NAME_EN) })
    ).toBeVisible();
    await expect(
      page.getByRole("option", { name: new RegExp(SYNTH_DEPT_NAME_EN_UPDATED) })
    ).toHaveCount(0);

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "03-hrms-quick-add-modal.png"),
      fullPage: true,
    });

    await page.keyboard.press("Escape");
    await quickAddDialog.getByRole("button", { name: "Cancel" }).click();
    await expect(quickAddDialog).toBeHidden();

    // Reactivate synthetic department, then verify it NOW appears in Quick Add
    await page.goto(`${FRONTEND_URL}/organization/departments`);
    await page.waitForLoadState("networkidle");
    const reactivatePromise = page.waitForResponse(
      (res) =>
        res.url().includes("/api/v1/Departments/") &&
        res.url().includes("/status") &&
        res.request().method() === "PATCH"
    );
    await page
      .getByRole("button", { name: `Activate: ${SYNTH_DEPT_NAME_EN_UPDATED}` })
      .click();
    expect([200, 204]).toContain((await reactivatePromise).status());
    await expect(
      page.locator("tbody tr", { hasText: SYNTH_DEPT_CODE }).first()
    ).toContainText("Active", { timeout: 10_000 });

    // Go back to Directory -> Quick Add -> Create disposable employee
    await page.goto(`${FRONTEND_URL}/hrms/employees`);
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "Add Employee" }).click();
    await expect(quickAddDialog).toBeVisible();

    await quickAddDialog
      .getByPlaceholder("e.g. Layla Haddad / ليلى حداد")
      .fill(SYNTH_EMP_NAME);
    await quickAddDialog
      .getByPlaceholder("layla.haddad@academy.eg")
      .fill(SYNTH_EMP_EMAIL);
    await quickAddDialog.getByPlaceholder("+20 100 000 0000").fill("+201001234567");

    await quickAddDialog.getByRole("combobox").first().click();
    await page.getByRole("option", { name: new RegExp(BRANCH_NAME) }).click();
    await expect(quickAddDialog.getByRole("combobox").nth(1)).toBeEnabled({
      timeout: 10_000,
    });

    await quickAddDialog.getByRole("combobox").nth(1).click();
    const synthDeptOption = page.getByRole("option", {
      name: new RegExp(SYNTH_DEPT_NAME_EN_UPDATED),
    });
    await expect(synthDeptOption).toBeVisible({ timeout: 10_000 });
    await synthDeptOption.click();

    const createEmpPromise = page.waitForResponse(
      (res) =>
        res.url().toLowerCase().includes("/api/v1/staff-members") &&
        res.request().method() === "POST"
    );
    await quickAddDialog.getByRole("button", { name: "Save Employee" }).click();
    const createEmpRes = await createEmpPromise;
    expect([200, 201]).toContain(createEmpRes.status());

    await page.waitForURL((url) => /\/hrms\/employees\/[^/]+$/.test(url.pathname), {
      timeout: 20_000,
    });
    await page.waitForLoadState("networkidle");

    // Verify header & Overview show synthetic department
    await expect(page.locator("h1")).toContainText(SYNTH_EMP_NAME);
    await expect(page.locator("body")).toContainText(SYNTH_DEPT_NAME_EN_UPDATED);

    // Edit Profile -> Clear Primary Department to None / Unassigned -> Save -> Reload
    await page.getByRole("button", { name: "Edit Profile" }).click();
    const empEditDialog = page.getByRole("dialog");
    await expect(empEditDialog).toBeVisible();
    await empEditDialog.getByRole("combobox").nth(1).click();
    await page.getByRole("option", { name: "None / Unassigned" }).click();

    const updateEmpPromise = page.waitForResponse(
      (res) =>
        res.url().toLowerCase().includes("/api/v1/staff-members/") &&
        res.request().method() === "PUT"
    );
    await empEditDialog.getByRole("button", { name: "Save Changes" }).click();
    expect([200, 204]).toContain((await updateEmpPromise).status());
    await expect(empEditDialog).toBeHidden({ timeout: 10_000 });

    await page.reload({ waitUntil: "networkidle" });
    await expect(page.locator("body")).toContainText("Unassigned");
    await expect(page.locator("body")).not.toContainText(SYNTH_DEPT_NAME_EN_UPDATED);

    // Check History tab for DepartmentChange with readable department names (no raw GUIDs)
    await page.getByRole("tab", { name: "History" }).click();
    const historyPanel = page.locator("#panel-history");
    await expect(historyPanel).toBeVisible();
    await expect(historyPanel).toContainText(/Department Change|DepartmentChange/);
    const historyTextAfterClear = await historyPanel.innerText();
    expect(historyTextAfterClear).not.toMatch(
      /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i
    );

    // Employment tab -> Transfer back to First Team & Elite Academy
    await page.getByRole("tab", { name: "Employment" }).click();
    await page.getByRole("button", { name: "Transfer Branch" }).click();
    const transferDialog = page.getByRole("dialog");
    await expect(transferDialog).toBeVisible();

    await transferDialog.getByRole("combobox").first().click();
    await page.getByRole("option", { name: new RegExp(BRANCH_NAME) }).click();
    await expect(transferDialog.getByRole("combobox").nth(1)).toBeEnabled({
      timeout: 10_000,
    });
    await transferDialog.getByRole("combobox").nth(1).click();
    await page.getByRole("option", { name: new RegExp(REAL_DEPT_NAME_EN) }).click();
    await transferDialog.locator("#transfer-reason").fill("E2E Reassignment");

    const transferPromise = page.waitForResponse(
      (res) =>
        res.url().toLowerCase().includes("/api/v1/staff-members/") &&
        res.url().toLowerCase().includes("/transfer") &&
        res.request().method() === "POST"
    );
    await transferDialog.getByRole("button", { name: "Confirm Transfer" }).click();
    expect([200, 204]).toContain((await transferPromise).status());
    await expect(transferDialog).toBeHidden({ timeout: 10_000 });

    await page.getByRole("tab", { name: "History" }).click();
    await expect(historyPanel).toContainText(REAL_DEPT_NAME_EN, { timeout: 10_000 });
    const historyTextAfterTransfer = await historyPanel.innerText();
    expect(historyTextAfterTransfer).not.toMatch(
      /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i
    );

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "04-hrms-employee-profile.png"),
      fullPage: true,
    });

    // Visit /hrms Overview -> verify WorkforcePulseCard & OperationalReportsModal
    await page.goto(`${FRONTEND_URL}/hrms`);
    await page.waitForLoadState("networkidle");

    const fteaBadgeLink = page.locator(
      'a[href*="/hrms/employees?primaryDepartmentId="]',
      { hasText: REAL_DEPT_NAME_EN }
    );
    await expect(fteaBadgeLink).toBeVisible({ timeout: 15_000 });
    const fteaBadgeText = await fteaBadgeLink.innerText();
    // Should include at least EMP-000001, EMP-000002, and E2E Test Runner => count >= 3
    expect(fteaBadgeText).toMatch(/\([3-9]\d*\s*—/);

    const branchBadgeLink = page.locator(
      'a[href*="/hrms/employees?homeBranchId="]',
      { hasText: BRANCH_NAME }
    );
    await expect(branchBadgeLink).toBeVisible();

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "05-hrms-overview-workforce-pulse.png"),
      fullPage: true,
    });

    // Open OperationalReportsModal (Workforce Census)
    await page.getByRole("button", { name: "Operational Reports" }).click();
    const reportsDialog = page.getByRole("dialog");
    await expect(reportsDialog).toBeVisible();
    await expect(reportsDialog).toContainText(BRANCH_NAME, { timeout: 15_000 });
    await expect(reportsDialog).toContainText(REAL_DEPT_NAME_EN);
    await page.keyboard.press("Escape");
    await expect(reportsDialog).toBeHidden();

    // Click department badge on WorkforcePulseCard -> navigates to pre-filtered directory
    await fteaBadgeLink.click();
    await page.waitForURL("**/hrms/employees?primaryDepartmentId=*", { timeout: 15_000 });
    await page.waitForLoadState("networkidle");

    await expect(page.locator("tbody tr", { hasText: "EMP-000001" })).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.locator("tbody tr", { hasText: "EMP-000002" })).toBeVisible();
    await expect(page.locator("tbody tr", { hasText: "EMP-000003" })).toHaveCount(0);

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "06-hrms-directory-filtered.png"),
      fullPage: true,
    });

    // ── CHECK 4: Arabic RTL Verification ─────────────────────────────────────
    // Cooldown to respect backend per-user 100 req/min sliding-window rate limiter
    await page.waitForTimeout(45_000);

    const langBtn = page.getByRole("button", { name: /Change language/i }).first();
    await expect(langBtn).toBeVisible({ timeout: 10_000 });
    await langBtn.click();
    await page.getByRole("menuitemradio", { name: /العربية/ }).click();

    await expect
      .poll(async () => page.evaluate(() => document.documentElement.dir))
      .toBe("rtl");
    await expect
      .poll(async () => page.evaluate(() => document.documentElement.lang))
      .toBe("ar");

    // /organization/departments in Arabic RTL
    await page.goto(`${FRONTEND_URL}/organization/departments`);
    await page.waitForLoadState("networkidle");
    await expect(page.locator("h1")).toContainText("الأقسام");
    await expect(page.locator("body")).toContainText(REAL_DEPT_NAME_AR);
    const deptArBody = await page.locator("body").innerText();
    expect(deptArBody).not.toMatch(/key\.not\.found|departments\.title|departments\.fields\./);
    const deptOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );
    expect(deptOverflow).toBe(false);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "07-ar-rtl-organization-departments.png"),
      fullPage: true,
    });

    // /hrms/employees in Arabic RTL
    await page.goto(`${FRONTEND_URL}/hrms/employees`);
    await page.waitForLoadState("networkidle");
    await expect(page.locator("body")).toContainText(REAL_DEPT_NAME_AR, { timeout: 15_000 });
    await expect(page.locator("body")).toContainText("غير محدد");
    const empArBody = await page.locator("body").innerText();
    expect(empArBody).not.toMatch(/key\.not\.found|staffMember\.directory\./);
    const empOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );
    expect(empOverflow).toBe(false);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "08-ar-rtl-hrms-employees.png"),
      fullPage: true,
    });

    // /hrms in Arabic RTL
    await page.goto(`${FRONTEND_URL}/hrms`);
    await page.waitForLoadState("networkidle");
    await expect(page.locator("h1")).toContainText("لوحة الموارد البشرية التنفيذية");
    await expect(page.locator("body")).toContainText(REAL_DEPT_NAME_AR);
    const hrmsArBody = await page.locator("body").innerText();
    expect(hrmsArBody).not.toMatch(/key\.not\.found|hrms\.overview\./);
    const hrmsOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );
    expect(hrmsOverflow).toBe(false);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "09-ar-rtl-hrms-overview.png"),
      fullPage: true,
    });

    console.log(
      "Check 1-4 Telemetry Summary:",
      JSON.stringify({
        consoleErrors: telemetry.consoleErrors,
        pageErrors: telemetry.pageErrors,
        client4xx: telemetry.client4xx,
        server5xx: telemetry.server5xx,
      })
    );
    expect(telemetry.pageErrors, `Page errors: ${telemetry.pageErrors.join("; ")}`).toEqual([]);
    expect(telemetry.server5xx, `5xx responses: ${telemetry.server5xx.join("; ")}`).toEqual([]);
    expect(
      telemetry.client4xx.filter((e) => e.startsWith("429")),
      `429 rate limits hit: ${telemetry.client4xx.join("; ")}`
    ).toEqual([]);
  });

  test("Check 5: Negative Authorization (Auditor 403) & Duplicate Code Validation (400/409)", async ({
    page,
  }) => {
    const telemetry = attachTelemetry(page);

    // 5A. Duplicate Code validation as Admin
    await loginAs(page, "ahly.admin@scripe-dev.local", "P@ssw0rd", "en");
    await page.goto(`${FRONTEND_URL}/organization/departments`);
    await page.waitForLoadState("networkidle");

    await page.getByRole("button", { name: "New Department" }).click();
    const formDialog = page.getByRole("dialog");
    await expect(formDialog).toBeVisible();

    await formDialog.locator("#dept-code").fill(REAL_DEPT_CODE);
    await formDialog.locator("#dept-name-en").fill("Duplicate Code Attempt");
    await formDialog.locator("#dept-name-ar").fill("محاولة تكرار الرمز");
    await formDialog.getByRole("combobox").first().click();
    await page.getByRole("option", { name: new RegExp(BRANCH_NAME) }).click();

    const dupResponsePromise = page.waitForResponse(
      (res) =>
        res.url().includes("/api/v1/Departments") && res.request().method() === "POST"
    );
    await formDialog.getByRole("button", { name: "Create Department" }).click();
    const dupRes = await dupResponsePromise;
    expect([400, 409]).toContain(dupRes.status());
    await expect(formDialog).toBeVisible();
    await expect(formDialog.locator("form")).toContainText(/already exists|duplicate|code/i);
    await formDialog.getByRole("button", { name: "Cancel" }).click();

    // 5B. Auditor negative auth check (T_AHLY_AUDITOR lacks departments.*)
    // First test API enforcement directly via Auditor login + CSRF + replay headers
    const auditorApiLogin = await page.request.post(`${BACKEND_URL}/api/v1/auth/admin/login`, {
      headers: {
        "Content-Type": "application/json",
        "X-Request-Timestamp": Date.now().toString(),
        "X-Request-Nonce": crypto.randomUUID(),
      },
      data: {
        identifier: "ahly.auditor@scripe-dev.local",
        password: "P@ssw0rd",
      },
    });
    expect(auditorApiLogin.status()).toBe(200);
    const auditorLoginJson = await auditorApiLogin.json();
    const auditorToken = auditorLoginJson.accessToken ?? auditorLoginJson.token;
    expect(auditorToken).toBeTruthy();

    const meRes = await page.request.get(`${BACKEND_URL}/api/v1/Admins/me`, {
      headers: { Authorization: `Bearer ${auditorToken}` },
    });
    expect(meRes.status()).toBe(200);
    const csrfToken =
      meRes.headers()["x-csrf-token"] ?? auditorApiLogin.headers()["x-csrf-token"] ?? "";

    // Direct API POST /api/v1/Departments MUST return 403 Forbidden
    const forbiddenRes = await page.request.post(`${BACKEND_URL}/api/v1/Departments`, {
      headers: {
        Authorization: `Bearer ${auditorToken}`,
        "Content-Type": "application/json",
        "X-Request-Timestamp": Date.now().toString(),
        "X-Request-Nonce": crypto.randomUUID(),
        ...(csrfToken ? { "X-CSRF-Token": csrfToken } : {}),
      },
      data: {
        code: "DEPT-AUDITOR-FAIL",
        name: "Unauthorized Department",
        nameEn: "Unauthorized Department",
        nameAr: "قسم غير مصرح",
        branchId: BRANCH_ID,
        isActive: true,
      },
    });
    expect(forbiddenRes.status()).toBe(403);

    // Direct UI navigation as Auditor to /organization/departments must block access & offer no create controls
    await loginAs(page, "ahly.auditor@scripe-dev.local", "P@ssw0rd", "en");
    await page.goto(`${FRONTEND_URL}/organization/departments`);
    await page.waitForLoadState("networkidle");
    const blockedUrl = !page.url().includes("/organization/departments");
    const noCreateBtn = (await page.getByRole("button", { name: "New Department" }).count()) === 0;
    expect(blockedUrl || noCreateBtn).toBe(true);

    expect(telemetry.pageErrors, `Page errors: ${telemetry.pageErrors.join("; ")}`).toEqual([]);
    expect(telemetry.server5xx, `5xx responses: ${telemetry.server5xx.join("; ")}`).toEqual([]);
  });
});
