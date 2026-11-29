import { test, expect, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const FRONTEND_URL = "http://localhost:3000";
const BACKEND_URL = "http://localhost:5035";
const TENANT_ID = "944caec0-f3fd-454c-878a-da833a3c7c6c";
const BRANCH_ID = "897396cb-fc93-4446-ad7b-dfdef3390460";
const REAL_DEPT_NAME_EN = "First Team & Elite Academy";
const REAL_DEPT_NAME_AR = "الفريق الأول والأكاديمية النخبوية";
const BRANCH_NAME = "Gezira Main Campus";

const ALPHA_NAME = "E2E Candidate Alpha";
const ALPHA_EMAIL = "e2e.candidate.alpha@scripe-dev.local";
const ALPHA_PHONE = "+201001112233";
const BETA_NAME = "E2E Candidate Beta";
const BETA_EMAIL = "e2e.candidate.beta@scripe-dev.local";
const RACE_NAME = "E2E Candidate Race";
const RACE_EMAIL = "e2e.candidate.race@scripe-dev.local";

const SCREENSHOT_DIR =
  process.env.PLAYWRIGHT_SCREENSHOT_DIR ??
  path.join(process.cwd(), "test-results", "recruitment-screenshots");
const PSQL_PATH = process.env.PSQL_PATH ?? "psql";
const PG_HOST = process.env.PGHOST ?? "localhost";
const PG_USER = process.env.PGUSER ?? "postgres";
const PG_DATABASE = process.env.PGDATABASE ?? "SCRIPE_UAT";

function runPsql(sql: string): string {
  if (!process.env.PGPASSWORD || process.env.E2E_DB_HARD_CLEANUP !== "1") {
    return "";
  }
  return execFileSync(
    PSQL_PATH,
    ["-h", PG_HOST, "-U", PG_USER, "-d", PG_DATABASE, "-t", "-A", "-c", sql],
    {
      env: process.env,
      encoding: "utf8",
    }
  ).trim();
}

function cleanupSyntheticRecruitmentData(): void {
  const sql = `
    DELETE FROM hrms.candidate_activities
    WHERE tenant_id = '${TENANT_ID}'
      AND candidate_id IN (
        SELECT id FROM hrms.candidates
        WHERE tenant_id = '${TENANT_ID}'
          AND (
            email IN ('${ALPHA_EMAIL}', '${BETA_EMAIL}', '${RACE_EMAIL}')
            OR full_name IN ('${ALPHA_NAME}', '${BETA_NAME}', '${RACE_NAME}')
          )
      );

    DELETE FROM hrms.candidate_documents
    WHERE tenant_id = '${TENANT_ID}'
      AND candidate_id IN (
        SELECT id FROM hrms.candidates
        WHERE tenant_id = '${TENANT_ID}'
          AND (
            email IN ('${ALPHA_EMAIL}', '${BETA_EMAIL}', '${RACE_EMAIL}')
            OR full_name IN ('${ALPHA_NAME}', '${BETA_NAME}', '${RACE_NAME}')
          )
      );

    DELETE FROM hrms.candidate_interviews
    WHERE tenant_id = '${TENANT_ID}'
      AND candidate_id IN (
        SELECT id FROM hrms.candidates
        WHERE tenant_id = '${TENANT_ID}'
          AND (
            email IN ('${ALPHA_EMAIL}', '${BETA_EMAIL}', '${RACE_EMAIL}')
            OR full_name IN ('${ALPHA_NAME}', '${BETA_NAME}', '${RACE_NAME}')
          )
      );

    DELETE FROM media.media_files
    WHERE tenant_id = '${TENANT_ID}'
      AND owner_entity_type_key = 'hrms.candidate'
      AND owner_entity_id IN (
        SELECT id FROM hrms.candidates
        WHERE tenant_id = '${TENANT_ID}'
          AND (
            email IN ('${ALPHA_EMAIL}', '${BETA_EMAIL}', '${RACE_EMAIL}')
            OR full_name IN ('${ALPHA_NAME}', '${BETA_NAME}', '${RACE_NAME}')
          )
      );

    DELETE FROM hrms.employment_lifecycle_changes
    WHERE tenant_id = '${TENANT_ID}'
      AND staff_member_id IN (
        SELECT id FROM hrms.staff_members
        WHERE tenant_id = '${TENANT_ID}'
          AND (
            email IN ('${ALPHA_EMAIL}', '${BETA_EMAIL}', '${RACE_EMAIL}')
            OR full_name IN ('${ALPHA_NAME}', '${BETA_NAME}', '${RACE_NAME}')
          )
      );

    DELETE FROM hrms.additional_department_assignments
    WHERE tenant_id = '${TENANT_ID}'
      AND staff_member_id IN (
        SELECT id FROM hrms.staff_members
        WHERE tenant_id = '${TENANT_ID}'
          AND (
            email IN ('${ALPHA_EMAIL}', '${BETA_EMAIL}', '${RACE_EMAIL}')
            OR full_name IN ('${ALPHA_NAME}', '${BETA_NAME}', '${RACE_NAME}')
          )
      );

    DELETE FROM hrms.candidates
    WHERE tenant_id = '${TENANT_ID}'
      AND (
        email IN ('${ALPHA_EMAIL}', '${BETA_EMAIL}', '${RACE_EMAIL}')
        OR full_name IN ('${ALPHA_NAME}', '${BETA_NAME}', '${RACE_NAME}')
      );

    DELETE FROM hrms.staff_members
    WHERE tenant_id = '${TENANT_ID}'
      AND (
        email IN ('${ALPHA_EMAIL}', '${BETA_EMAIL}', '${RACE_EMAIL}')
        OR full_name IN ('${ALPHA_NAME}', '${BETA_NAME}', '${RACE_NAME}')
      );

    DELETE FROM hrms.outbox_messages
    WHERE content LIKE '%${ALPHA_NAME}%'
       OR content LIKE '%${ALPHA_EMAIL}%'
       OR content LIKE '%${BETA_NAME}%'
       OR content LIKE '%${BETA_EMAIL}%'
       OR content LIKE '%${RACE_NAME}%'
       OR content LIKE '%${RACE_EMAIL}%';
  `;
  runPsql(sql);
}

function getIdentityBaselineCounts(): { users: number; admins: number } | null {
  if (!process.env.PGPASSWORD || process.env.E2E_DB_HARD_CLEANUP !== "1") {
    return null;
  }
  const users = Number(
    runPsql(`SELECT count(*) FROM identity.users WHERE tenant_id = '${TENANT_ID}';`)
  );
  const admins = Number(
    runPsql(`SELECT count(*) FROM identity.admins WHERE tenant_id = '${TENANT_ID}';`)
  );
  return { users, admins };
}

function getFutureDateIso(daysAhead: number): string {
  const date = new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function toDateTimeLocal(daysAhead: number, hour: number, minute = 0): string {
  const date = new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

async function loginAs(
  page: Page,
  email: string,
  password: string,
  lang: "en" | "ar" = "en",
  theme: "dark" | "light" = "light"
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
    { targetLang: lang, targetTheme: theme }
  );
  await page.reload({ waitUntil: "domcontentloaded" });

  await page.locator("#identifier").fill(email);
  await page.locator("#password").fill(password);
  const submitBtn = page.locator("form button[type='submit']").first();
  await expect(submitBtn).toBeEnabled({ timeout: 10_000 });
  await submitBtn.click();

  await page.waitForURL((url) => !url.pathname.includes("/login"), {
    timeout: 30_000,
  });
  await page.waitForLoadState("networkidle");
}

async function apiLogin(page: Page, email: string, password: string) {
  const loginRes = await page.request.post(
    `${BACKEND_URL}/api/v1/auth/admin/login`,
    {
      headers: {
        "Content-Type": "application/json",
        "X-Request-Timestamp": Date.now().toString(),
        "X-Request-Nonce": crypto.randomUUID(),
      },
      data: { identifier: email, password },
    }
  );
  expect(loginRes.status()).toBe(200);
  const json = await loginRes.json();
  const token: string = json.accessToken ?? json.token;
  expect(token).toBeTruthy();

  const meRes = await page.request.get(`${BACKEND_URL}/api/v1/Admins/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  expect(meRes.status()).toBe(200);
  const csrfToken =
    meRes.headers()["x-csrf-token"] ?? loginRes.headers()["x-csrf-token"] ?? "";

  return { token, csrfToken };
}

function authMutationHeaders(token: string, csrfToken: string) {
  return {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
    "X-Request-Timestamp": Date.now().toString(),
    "X-Request-Nonce": crypto.randomUUID(),
    ...(csrfToken ? { "X-CSRF-Token": csrfToken } : {}),
  };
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

test.describe("SCRIPE HRMS Recruitment & Interviews E2E", () => {
  test.describe.configure({ mode: "serial", timeout: 360_000 });
  test.use({ actionTimeout: 20_000 });

  test.beforeAll(() => {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
    cleanupSyntheticRecruitmentData();
  });

  test.afterAll(() => {
    cleanupSyntheticRecruitmentData();
  });

  test("Full Recruitment Lifecycle: Sidebar, Candidate CRUD, Multi-Round Interviews, Docs, Rejection, Future-Date Conversion, Arabic RTL", async ({
    page,
  }) => {
    const telemetry = attachTelemetry(page);
    const identityBaseline = getIdentityBaselineCounts();

    // ── 1. Login & Verify Sidebar Position #2 in HRMS Staff Management (EN) ──
    await loginAs(page, "ahly.admin@scripe-dev.local", "P@ssw0rd", "en", "light");

    // Switch to HRMS workspace by visiting /hrms (automatically activates HRMS Staff Management sidebar)
    await page.goto(`${FRONTEND_URL}/hrms`);
    await page.waitForLoadState("networkidle");

    const recruitmentLink = page.locator('aside a[href="/hrms/recruitment"], nav a[href="/hrms/recruitment"], a[href="/hrms/recruitment"]').first();
    await expect(recruitmentLink).toBeVisible({ timeout: 15_000 });

    // Check exact 1..12 ordering inside HRMS Staff Management sidebar panel
    const hrmsHrefs = await page.evaluate(() => {
      const panel = document.querySelector("aside") ?? document;
      const anchors = Array.from(
        panel.querySelectorAll('a[href^="/hrms"]')
      ) as HTMLAnchorElement[];
      return anchors.map((a) => new URL(a.href).pathname);
    });
    const overviewIdx = hrmsHrefs.indexOf("/hrms");
    const recruitIdx = hrmsHrefs.indexOf("/hrms/recruitment");
    const staffIdx = hrmsHrefs.indexOf("/hrms/employees");
    const payrollIdx = hrmsHrefs.indexOf("/hrms/payroll");
    expect(overviewIdx).toBeGreaterThanOrEqual(0);
    expect(recruitIdx).toBe(overviewIdx + 1);
    expect(staffIdx).toBe(recruitIdx + 1);
    expect(payrollIdx).toBe(overviewIdx + 11);
    expect(hrmsHrefs.slice(overviewIdx, overviewIdx + 12)).toEqual([
      "/hrms",
      "/hrms/recruitment",
      "/hrms/employees",
      "/hrms/employment-records",
      "/hrms/staff-assignments",
      "/hrms/staff-competencies",
      "/hrms/qualifications",
      "/hrms/certifications",
      "/hrms/staff-availabilities",
      "/hrms/job-positions",
      "/hrms/job-grades",
      "/hrms/payroll",
    ]);

    await recruitmentLink.click();
    await page.waitForURL("**/hrms/recruitment", { timeout: 15_000 });
    await page.waitForLoadState("networkidle");

    await expect(page.locator("h1")).toContainText("Recruitment & Interviews");

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "01-en-light-recruitment-directory.png"),
      fullPage: true,
    });

    expect(telemetry.pageErrors).toEqual([]);
    expect(telemetry.server5xx).toEqual([]);

    // ── 2. Create Candidate Alpha & Verify Filters + Edit ─────────────────────
    await page.getByRole("button", { name: "Add Candidate" }).first().click();
    const createDialog = page.getByRole("dialog");
    await expect(createDialog).toBeVisible();

    const inputs = createDialog.locator("input");
    await inputs.nth(0).fill(ALPHA_NAME);
    await inputs.nth(1).fill(ALPHA_EMAIL);
    await inputs.nth(2).fill(ALPHA_PHONE);
    await inputs.nth(3).fill("First Team Fitness Trainer");

    // Pick Job Position if options exist, Source = Referral, Branch = Gezira, Dept = FTEA
    const formCombos = createDialog.getByRole("combobox");
    await formCombos.nth(0).click();
    const firstJobOpt = page
      .getByRole("option")
      .filter({ hasNotText: /None|Unassigned/i })
      .first();
    if ((await firstJobOpt.count()) > 0) {
      await firstJobOpt.click();
    } else {
      await page.keyboard.press("Escape");
    }

    await formCombos.nth(2).click();
    await page.getByRole("option", { name: "Referral" }).click();

    await formCombos.nth(3).click();
    await page.getByRole("option", { name: new RegExp(BRANCH_NAME) }).click();

    await expect(formCombos.nth(4)).toBeEnabled({ timeout: 10_000 });
    await formCombos.nth(4).click();
    await page
      .getByRole("option", { name: new RegExp(REAL_DEPT_NAME_EN) })
      .click();

    const createCandidateResp = page.waitForResponse(
      (res) =>
        res.url().includes("/api/v1/Candidates") &&
        res.request().method() === "POST"
    );
    await createDialog.getByRole("button", { name: "Create Candidate" }).click();
    const createRes = await createCandidateResp;
    expect(createRes.status()).toBe(201);
    const createdJson = await createRes.json();
    const alphaId = createdJson.id as string;
    expect(alphaId).toBeTruthy();

    await expect(createDialog).toBeHidden({ timeout: 10_000 });
    const alphaRow = page.locator("tbody tr", { hasText: ALPHA_NAME }).first();
    await expect(alphaRow).toBeVisible({ timeout: 15_000 });
    await expect(alphaRow).toContainText(BRANCH_NAME);
    await expect(alphaRow).toContainText(REAL_DEPT_NAME_EN);

    // Filter test
    const searchInput = page.getByPlaceholder(/Search by candidate code/i);
    await searchInput.fill(ALPHA_EMAIL);
    await expect(alphaRow).toBeVisible();
    await searchInput.fill("");

    // Navigate to Candidate Alpha Profile
    await page.goto(`${FRONTEND_URL}/hrms/recruitment/${alphaId}`);
    await page.waitForLoadState("networkidle");
    await expect(page.locator("h1")).toContainText(ALPHA_NAME);

    // Edit Candidate Profile
    await page.getByRole("button", { name: "Edit Candidate" }).click();
    const editDialog = page.getByRole("dialog");
    await expect(editDialog).toBeVisible();
    await editDialog.locator("textarea").fill("Edited candidate summary note");
    const updateResp = page.waitForResponse(
      (res) =>
        res.url().includes(`/api/v1/Candidates/${alphaId}`) &&
        res.request().method() === "PUT"
    );
    await editDialog.getByRole("button", { name: "Save Changes" }).click();
    expect((await updateResp).status()).toBe(204);
    await expect(editDialog).toBeHidden({ timeout: 10_000 });

    // Advance New -> Screening
    const screeningResp = page.waitForResponse(
      (res) =>
        res.url().includes(`/api/v1/Candidates/${alphaId}/status`) &&
        res.request().method() === "PATCH"
    );
    await page.getByRole("button", { name: "Move to Screening" }).click();
    expect((await screeningResp).status()).toBe(200);
    await expect(page.locator("body")).toContainText("Screening");

    // ── 3. Multi-Round Interviews (Round 1 Reschedule+Hold, Round 2 Cancel, Round 3 StrongHire)
    await page.getByRole("tab", { name: /Interviews/i }).click();

    // Round 1: Schedule PhoneScreen with Interviewer Staff Member
    await page.getByRole("button", { name: "Schedule Interview" }).first().click();
    let interviewDialog = page.getByRole("dialog");
    await expect(interviewDialog).toBeVisible();
    const dtInputs = interviewDialog.locator('input[type="datetime-local"]');
    await dtInputs.nth(0).fill(toDateTimeLocal(2, 10, 0));
    await dtInputs.nth(1).fill(toDateTimeLocal(2, 10, 45));
    // Select interviewer staff member (combobox index 1: combobox 0 = Interview Type, combobox 1 = Interviewer Staff)
    await interviewDialog.getByRole("combobox").nth(1).click();
    const firstInterviewer = page
      .getByRole("option")
      .filter({ hasNotText: /None|Unassigned/i })
      .first();
    if ((await firstInterviewer.count()) > 0) {
      await firstInterviewer.click();
    } else {
      await page.keyboard.press("Escape");
      await interviewDialog.locator("input").nth(2).fill("Mohamed Ahmed");
    }
    await interviewDialog.locator("input").nth(3).fill("Room 101");

    const schedule1Resp = page.waitForResponse(
      (res) =>
        res.url().includes(`/api/v1/Candidates/${alphaId}/interviews`) &&
        res.request().method() === "POST"
    );
    await interviewDialog
      .getByRole("button", { name: "Schedule Interview" })
      .click();
    expect((await schedule1Resp).status()).toBe(201);
    await expect(interviewDialog).toBeHidden({ timeout: 10_000 });
    await expect(page.locator("body")).toContainText("Round #1");

    // Reschedule Round 1
    await page.getByRole("button", { name: "Reschedule" }).first().click();
    interviewDialog = page.getByRole("dialog");
    await expect(interviewDialog).toBeVisible();
    const reschedInputs = interviewDialog.locator('input[type="datetime-local"]');
    await reschedInputs.nth(0).fill(toDateTimeLocal(3, 11, 30));
    await reschedInputs.nth(1).fill(toDateTimeLocal(3, 12, 15));
    const reschedResp = page.waitForResponse(
      (res) => res.url().includes("/reschedule") && res.request().method() === "PATCH"
    );
    await interviewDialog.getByRole("button", { name: "Confirm Reschedule" }).click();
    expect((await reschedResp).status()).toBe(200);
    await expect(interviewDialog).toBeHidden({ timeout: 10_000 });
    await expect(page.locator("body")).toContainText("Rescheduled");

    // Evaluate Round 1 (Hold, 74)
    await page.getByRole("button", { name: "Evaluate & Score" }).first().click();
    let evalDialog = page.getByRole("dialog");
    await expect(evalDialog).toBeVisible();
    await evalDialog.locator('input[type="number"]').fill("74");
    await evalDialog.getByRole("combobox").click();
    await page.getByRole("option", { name: "Hold" }).click();
    await evalDialog
      .locator("textarea")
      .first()
      .fill("Solid coaching knowledge; verify field drills next round.");
    const eval1Resp = page.waitForResponse(
      (res) => res.url().includes("/evaluate") && res.request().method() === "PATCH"
    );
    await evalDialog.getByRole("button", { name: "Save Evaluation" }).click();
    expect((await eval1Resp).status()).toBe(200);
    await expect(evalDialog).toBeHidden({ timeout: 10_000 });
    await expect(page.locator("body")).toContainText("74/100");

    // Round 2: Schedule & Cancel (manual interviewer name)
    await page.getByRole("button", { name: "Schedule Interview" }).first().click();
    interviewDialog = page.getByRole("dialog");
    await interviewDialog.getByRole("combobox").first().click();
    await page.getByRole("option", { name: "Practical / Field Evaluation" }).click();
    const dt2Inputs = interviewDialog.locator('input[type="datetime-local"]');
    await dt2Inputs.nth(0).fill(toDateTimeLocal(4, 14, 0));
    await dt2Inputs.nth(1).fill(toDateTimeLocal(4, 15, 0));
    await interviewDialog.locator("input").nth(2).fill("Coach Khaled Mansour");
    await interviewDialog.locator("input").nth(3).fill("Gezira Training Pitch 2");
    const schedule2Resp = page.waitForResponse(
      (res) =>
        res.url().includes(`/api/v1/Candidates/${alphaId}/interviews`) &&
        res.request().method() === "POST"
    );
    await interviewDialog
      .getByRole("button", { name: "Schedule Interview" })
      .click();
    expect((await schedule2Resp).status()).toBe(201);
    await expect(interviewDialog).toBeHidden({ timeout: 10_000 });
    await expect(page.locator("body")).toContainText("Round #2");

    // Cancel Round 2
    await page.getByRole("button", { name: "Cancel Round" }).first().click();
    const cancelConfirm = page.getByRole("alertdialog");
    await expect(cancelConfirm).toBeVisible();
    await cancelConfirm.locator("textarea").fill("Turf maintenance reschedule");
    const cancelResp = page.waitForResponse(
      (res) => res.url().includes("/cancel") && res.request().method() === "PATCH"
    );
    await cancelConfirm.getByRole("button", { name: "Cancel Interview" }).click();
    expect((await cancelResp).status()).toBe(200);
    await expect(cancelConfirm).toBeHidden({ timeout: 10_000 });
    await expect(page.locator("body")).toContainText("Cancelled");

    // Round 3: Schedule FinalExecutive & Evaluate StrongHire (92)
    await page.getByRole("button", { name: "Schedule Interview" }).first().click();
    interviewDialog = page.getByRole("dialog");
    await interviewDialog.getByRole("combobox").first().click();
    await page.getByRole("option", { name: "Final Executive" }).click();
    const dt3Inputs = interviewDialog.locator('input[type="datetime-local"]');
    await dt3Inputs.nth(0).fill(toDateTimeLocal(5, 16, 0));
    await dt3Inputs.nth(1).fill(toDateTimeLocal(5, 17, 0));
    await interviewDialog.locator("input").nth(2).fill("Executive Committee");
    await interviewDialog.locator("input").nth(3).fill("Main Executive Boardroom");
    const schedule3Resp = page.waitForResponse(
      (res) =>
        res.url().includes(`/api/v1/Candidates/${alphaId}/interviews`) &&
        res.request().method() === "POST"
    );
    await interviewDialog
      .getByRole("button", { name: "Schedule Interview" })
      .click();
    expect((await schedule3Resp).status()).toBe(201);
    await expect(interviewDialog).toBeHidden({ timeout: 10_000 });
    await expect(page.locator("body")).toContainText("Round #3");

    await page.getByRole("button", { name: "Evaluate & Score" }).first().click();
    evalDialog = page.getByRole("dialog");
    await evalDialog.locator('input[type="number"]').fill("92");
    await evalDialog.getByRole("combobox").click();
    await page.getByRole("option", { name: "Strong Hire" }).click();
    await evalDialog
      .locator("textarea")
      .first()
      .fill("Outstanding academy leadership & technical readiness.");
    const eval3Resp = page.waitForResponse(
      (res) => res.url().includes("/evaluate") && res.request().method() === "PATCH"
    );
    await evalDialog.getByRole("button", { name: "Save Evaluation" }).click();
    expect((await eval3Resp).status()).toBe(200);
    await expect(evalDialog).toBeHidden({ timeout: 10_000 });

    // Confirm all 3 rounds preserved across reload
    await page.reload({ waitUntil: "networkidle" });
    await page.getByRole("tab", { name: /Interviews/i }).click();
    await expect(page.locator("body")).toContainText("Round #1");
    await expect(page.locator("body")).toContainText("Round #2");
    await expect(page.locator("body")).toContainText("Round #3");
    await expect(page.locator("body")).toContainText("92/100");
    await expect(page.locator("body")).toContainText("74/100");

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "02-en-candidate-multi-round-interviews.png"),
      fullPage: true,
    });

    // ── 4. Documents: Upload CV (.pdf), Upload Secondary (.txt), Download Session, Delete Secondary
    await page.getByRole("tab", { name: /Documents/i }).click();
    const uploadForm = page
      .locator("form")
      .filter({ has: page.locator('input[type="file"]') })
      .first();
    const fileInput = uploadForm.locator('input[type="file"]');

    await fileInput.setInputFiles({
      name: "alpha-cv.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< >>\n%%EOF\n"),
    });
    const docInputs = uploadForm.locator('input[type="text"], input:not([type])');
    await docInputs.nth(0).fill("Alpha Coaching CV");

    const upload1Resp = page.waitForResponse(
      (res) =>
        res.url().includes(`/api/v1/Candidates/${alphaId}/documents/upload`) &&
        res.request().method() === "POST"
    );
    await page.getByRole("button", { name: "Upload Document" }).click();
    expect((await upload1Resp).status()).toBe(201);
    await expect(page.locator("body")).toContainText("Alpha Coaching CV");

    // Upload second doc & delete it
    await fileInput.setInputFiles({
      name: "alpha-ref.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("Reference check note for E2E Alpha."),
    });
    await docInputs.nth(0).fill("Reference Letter Temporary");
    const upload2Resp = page.waitForResponse(
      (res) =>
        res.url().includes(`/api/v1/Candidates/${alphaId}/documents/upload`) &&
        res.request().method() === "POST"
    );
    await page.getByRole("button", { name: "Upload Document" }).click();
    expect((await upload2Resp).status()).toBe(201);
    await expect(page.locator("body")).toContainText("Reference Letter Temporary");

    // Test authenticated document download on primary CV (200 OK + browser file download)
    const cvCard = page
      .locator(".grid > div", { hasText: "Alpha Coaching CV" })
      .first();
    const [downloadEvent, dlRes] = await Promise.all([
      page.waitForEvent("download"),
      page.waitForResponse(
        (res) =>
          res.url().includes(`/api/v1/Candidates/${alphaId}/documents/`) &&
          res.url().includes("/download") &&
          res.request().method() === "GET"
      ),
      cvCard.locator('button[title="Secure Download"]').first().click(),
    ]);
    expect(dlRes.status()).toBe(200);
    expect(downloadEvent.suggestedFilename()).toBe("alpha-cv.pdf");

    // Delete secondary doc
    const tempCard = page
      .locator(".grid > div", { hasText: "Reference Letter Temporary" })
      .first();
    await tempCard.locator('button[title="Delete"]').first().click();
    const delDocDialog = page.getByRole("alertdialog");
    await expect(delDocDialog).toBeVisible();
    const delDocResp = page.waitForResponse(
      (res) => res.url().includes("/documents/") && res.request().method() === "DELETE"
    );
    await delDocDialog.getByRole("button", { name: "Delete" }).click();
    expect((await delDocResp).status()).toBe(204);
    await expect(page.locator("body")).not.toContainText("Reference Letter Temporary");

    // ── 5. Rejection & Blocked Invalid Conversion on Candidate Beta ──────────
    const adminAuth = await apiLogin(page, "ahly.admin@scripe-dev.local", "P@ssw0rd");

    const alphaDetailRes = await page.request.get(
      `${BACKEND_URL}/api/v1/Candidates/${alphaId}`,
      { headers: { Authorization: `Bearer ${adminAuth.token}` } }
    );
    expect(alphaDetailRes.status()).toBe(200);
    const alphaDetail = await alphaDetailRes.json();
    const encryptedBranchId = alphaDetail.intendedBranchId as string;
    expect(encryptedBranchId).toBeTruthy();

    const betaCreateRes = await page.request.post(
      `${BACKEND_URL}/api/v1/Candidates`,
      {
        headers: authMutationHeaders(adminAuth.token, adminAuth.csrfToken),
        data: {
          fullName: BETA_NAME,
          email: BETA_EMAIL,
          intendedBranchId: encryptedBranchId,
          applicationDate: new Date().toISOString(),
          source: "LinkedIn",
        },
      }
    );
    expect(betaCreateRes.status()).toBe(201);
    const { id: betaId } = await betaCreateRes.json();

    const betaRejectRes = await page.request.patch(
      `${BACKEND_URL}/api/v1/Candidates/${betaId}/status`,
      {
        headers: authMutationHeaders(adminAuth.token, adminAuth.csrfToken),
        data: {
          status: "Rejected",
          decisionReason: "Failed tactical methodology review",
        },
      }
    );
    expect(betaRejectRes.status()).toBe(200);

    // Non-Accepted conversion must fail closed (400/409)
    const blockedConvertRes = await page.request.post(
      `${BACKEND_URL}/api/v1/Candidates/${betaId}/convert`,
      {
        headers: authMutationHeaders(adminAuth.token, adminAuth.csrfToken),
        data: { homeBranchId: encryptedBranchId, hireDate: getFutureDateIso(7) },
      }
    );
    expect(blockedConvertRes.status()).toBeGreaterThanOrEqual(400);
    expect(blockedConvertRes.status()).toBeLessThan(500);

    // Invalid transition Rejected -> Accepted must fail closed (422)
    const invalidTransRes = await page.request.patch(
      `${BACKEND_URL}/api/v1/Candidates/${betaId}/status`,
      {
        headers: authMutationHeaders(adminAuth.token, adminAuth.csrfToken),
        data: { status: "Accepted", decisionReason: "Should not bypass screening" },
      }
    );
    expect(invalidTransRes.status()).toBeGreaterThanOrEqual(400);
    expect(invalidTransRes.status()).toBeLessThan(500);

    // Respect backend per-user 100 req/min sliding-window rate limiter before conversion + employee profile navigation
    await page.waitForTimeout(35_000);

    // ── 6. Accept Candidate Alpha & Convert with Future Hire Date -> PendingStart
    await page.getByRole("button", { name: "Final Decision" }).click();
    const decisionDialog = page.getByRole("dialog");
    await expect(decisionDialog).toBeVisible();
    await decisionDialog
      .locator("textarea")
      .first()
      .fill("Approved after Round 3 executive panel.");
    const acceptResp = page.waitForResponse(
      (res) =>
        res.url().includes(`/api/v1/Candidates/${alphaId}/status`) &&
        res.request().method() === "PATCH"
    );
    await decisionDialog.getByRole("button", { name: "Confirm Status Update" }).click();
    expect((await acceptResp).status()).toBe(200);
    await expect(decisionDialog).toBeHidden({ timeout: 10_000 });

    const convertBtn = page.getByRole("button", { name: "Convert to Employee" });
    await expect(convertBtn).toBeVisible({ timeout: 10_000 });
    await convertBtn.click();

    const convertDialog = page.getByRole("dialog");
    await expect(convertDialog).toBeVisible();
    const futureHireDate = getFutureDateIso(14);
    await convertDialog.locator('input[type="date"]').fill(futureHireDate);
    await expect(convertDialog).toContainText(/Pending\s*Start/);

    const convertRespPromise = page.waitForResponse(
      (res) =>
        res.url().includes(`/api/v1/Candidates/${alphaId}/convert`) &&
        res.request().method() === "POST"
    );
    await convertDialog
      .getByRole("button", { name: "Convert to Employee" })
      .click();
    const convertRes = await convertRespPromise;
    expect(convertRes.status()).toBe(201);
    const convertJson = await convertRes.json();
    expect(convertJson.employeeCode).toMatch(/^EMP-\d+$/);
    expect(convertJson.lifecycleStatus).toBe("PendingStart");
    const createdStaffId = convertJson.staffMemberId as string;

    await expect(convertDialog).toContainText(convertJson.employeeCode);
    await convertDialog.getByRole("button", { name: "Open Employee Profile" }).click();
    await page.waitForURL(`**/hrms/employees/${createdStaffId}`, {
      timeout: 15_000,
    });
    await page.waitForLoadState("networkidle");

    await expect(page.locator("body")).toContainText(convertJson.employeeCode);
    await expect(page.locator("body")).toContainText(BRANCH_NAME);
    await expect(page.locator("body")).toContainText(REAL_DEPT_NAME_EN);
    await expect(page.locator("body")).toContainText(/Pending\s*Start/i);

    await page.getByRole("tab", { name: /History/i }).click();
    await expect(page.locator("body")).toContainText("Hire");

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "03-en-converted-employee-profile.png"),
      fullPage: true,
    });

    // Verify back on Candidate Alpha: Converted banner, no Edit/Convert buttons
    await page.goto(`${FRONTEND_URL}/hrms/recruitment/${alphaId}`);
    await page.waitForLoadState("networkidle");
    await expect(page.locator("body")).toContainText("Converted to Official Employee");
    await expect(
      page.getByRole("button", { name: "Convert to Employee" })
    ).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Edit Candidate" })).toHaveCount(0);

    // Check Activity History tab on Candidate Alpha
    await page.getByRole("tab", { name: /Activity History|History/i }).click();
    await expect(page.locator("body")).toContainText(/Converted/i);

    // Verify Identity account & admin counts unchanged (zero auto-provisioning!)
    const identityAfter = getIdentityBaselineCounts();
    if (identityBaseline && identityAfter) {
      expect(identityAfter.users).toBe(identityBaseline.users);
      expect(identityAfter.admins).toBe(identityBaseline.admins);
    }

    // ── 7. Atomic Concurrent Duplicate Conversion Guard (409 Conflict) ────────
    const raceCreateRes = await page.request.post(
      `${BACKEND_URL}/api/v1/Candidates`,
      {
        headers: authMutationHeaders(adminAuth.token, adminAuth.csrfToken),
        data: {
          fullName: RACE_NAME,
          email: RACE_EMAIL,
          intendedBranchId: encryptedBranchId,
          applicationDate: new Date().toISOString(),
          source: "Direct",
        },
      }
    );
    expect(raceCreateRes.status()).toBe(201);
    const { id: raceId } = await raceCreateRes.json();

    const raceScreenRes = await page.request.patch(
      `${BACKEND_URL}/api/v1/Candidates/${raceId}/status`,
      {
        headers: authMutationHeaders(adminAuth.token, adminAuth.csrfToken),
        data: { status: "Screening" },
      }
    );
    expect(raceScreenRes.status()).toBe(200);

    const raceAcceptRes = await page.request.patch(
      `${BACKEND_URL}/api/v1/Candidates/${raceId}/status`,
      {
        headers: authMutationHeaders(adminAuth.token, adminAuth.csrfToken),
        data: { status: "Accepted", decisionReason: "Race condition guard test" },
      }
    );
    expect(raceAcceptRes.status()).toBe(200);

    const [convA, convB] = await Promise.all([
      page.request.post(`${BACKEND_URL}/api/v1/Candidates/${raceId}/convert`, {
        headers: authMutationHeaders(adminAuth.token, adminAuth.csrfToken),
        data: { homeBranchId: encryptedBranchId, hireDate: getFutureDateIso(5) },
      }),
      page.request.post(`${BACKEND_URL}/api/v1/Candidates/${raceId}/convert`, {
        headers: authMutationHeaders(adminAuth.token, adminAuth.csrfToken),
        data: { homeBranchId: encryptedBranchId, hireDate: getFutureDateIso(5) },
      }),
    ]);
    const raceStatuses = [convA.status(), convB.status()].sort((a, b) => a - b);
    expect(raceStatuses).toEqual([201, 409]);

    // Cooldown before switching language / reloading to avoid 100 req/min rate limit
    await page.waitForTimeout(45_000);

    // ── 8. Arabic RTL & Dark Mode Verification ────────────────────────────────
    await page.evaluate(() => {
      localStorage.setItem("scr_lang", "ar");
      localStorage.setItem("scr_pref_lang", "ar");
      localStorage.setItem("theme", "dark");
      localStorage.setItem("scr_theme", "dark");
      document.cookie = "scr_lang=ar; path=/; max-age=31536000; samesite=lax";
    });
    await page.goto(`${FRONTEND_URL}/hrms/recruitment`);
    await page.waitForLoadState("networkidle");

    await expect
      .poll(async () => page.evaluate(() => document.documentElement.dir))
      .toBe("rtl");
    await expect(page.locator("h1")).toContainText("التوظيف والمقابلات");
    await expect(page.locator("body")).toContainText(REAL_DEPT_NAME_AR);

    const arBody = await page.locator("body").innerText();
    expect(arBody).not.toMatch(/key\.not\.found|recruitment\.status\.|recruitment\.pipeline\./);

    const arDirOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );
    expect(arDirOverflow).toBe(false);

    // Verify Arabic Sidebar order #2 is التوظيف والمقابلات
    const arRecruitmentNav = page.locator('a[href="/hrms/recruitment"]').first();
    if ((await arRecruitmentNav.count()) > 0) {
      await expect(arRecruitmentNav).toContainText("التوظيف والمقابلات");
    }

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "04-ar-rtl-dark-recruitment-directory.png"),
      fullPage: true,
    });

    await page.goto(`${FRONTEND_URL}/hrms/recruitment/${alphaId}`);
    await page.waitForLoadState("networkidle");
    const arProfileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );
    expect(arProfileOverflow).toBe(false);
    await expect(page.locator("body")).toContainText("تم التحويل إلى موظف رسمي");

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "05-ar-rtl-dark-candidate-converted-profile.png"),
      fullPage: true,
    });

    // ── 9. Negative Auth Check: ahly.auditor lacks candidates.* & interviews.*
    const auditorAuth = await apiLogin(
      page,
      "ahly.auditor@scripe-dev.local",
      "P@ssw0rd"
    );
    const auditorCreateRes = await page.request.post(
      `${BACKEND_URL}/api/v1/Candidates`,
      {
        headers: authMutationHeaders(auditorAuth.token, auditorAuth.csrfToken),
        data: {
          fullName: "Auditor Unauthorized",
          applicationDate: new Date().toISOString(),
        },
      }
    );
    expect(auditorCreateRes.status()).toBe(403);

    const auditorConvertRes = await page.request.post(
      `${BACKEND_URL}/api/v1/Candidates/${alphaId}/convert`,
      {
        headers: authMutationHeaders(auditorAuth.token, auditorAuth.csrfToken),
        data: { homeBranchId: encryptedBranchId },
      }
    );
    expect(auditorConvertRes.status()).toBe(403);

    await loginAs(page, "ahly.auditor@scripe-dev.local", "P@ssw0rd", "en", "light");
    await page.goto(`${FRONTEND_URL}/hrms/recruitment`);
    await page.waitForLoadState("networkidle");
    const auditorBlockedUrl = !page.url().includes("/hrms/recruitment");
    const auditorNoAddBtn =
      (await page.getByRole("button", { name: "Add Candidate" }).count()) === 0;
    expect(auditorBlockedUrl || auditorNoAddBtn).toBe(true);

    // Telemetry gates (excluding expected negative 403/400/409 intentional API assertions)
    expect(
      telemetry.pageErrors,
      `Page errors: ${telemetry.pageErrors.join("; ")}`
    ).toEqual([]);
    expect(
      telemetry.server5xx,
      `5xx responses: ${telemetry.server5xx.join("; ")}`
    ).toEqual([]);
    expect(
      telemetry.client4xx.filter((e) => e.startsWith("429")),
      `429 rate limits hit: ${telemetry.client4xx.join("; ")}`
    ).toEqual([]);
  });
});
