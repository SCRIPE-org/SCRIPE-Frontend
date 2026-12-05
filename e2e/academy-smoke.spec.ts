import { test, expect, type Page } from "@playwright/test";

test.use({ channel: "chrome" });

const API_BASE = (
  process.env.PLAYWRIGHT_API_URL ||
  process.env.E2E_API_URL ||
  "http://localhost:5035"
).replace(/\/+$/, "");

function resolveUatPassword(): string {
  const pwd =
    process.env.UAT_PASSWORD ||
    process.env.SCRIPE_UAT_PASSWORD ||
    process.env.E2E_ADMIN_PASSWORD ||
    process.env.ADMIN_PASSWORD ||
    process.env.DEV_SEED_PASSWORD ||
    "";
  if (!pwd) {
    throw new Error(
      "UAT_PASSWORD, SCRIPE_UAT_PASSWORD, E2E_ADMIN_PASSWORD, ADMIN_PASSWORD, or DEV_SEED_PASSWORD must be configured.",
    );
  }
  return pwd;
}

async function waitForPageSettled(page: Page): Promise<void> {
  await page.waitForLoadState("domcontentloaded");
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.locator("main, #nexus-content, [role='main']").first().waitFor({
    state: "visible",
    timeout: 15_000,
  });
}

test.describe("SCRIPE Academy Real Browser Smoke Acceptance", () => {
  test.describe.configure({ mode: "serial", timeout: 240_000 });

  const adminEmail =
    process.env.UAT_USERNAME || process.env.SCRIPE_UAT_USERNAME || "uat.tenantadmin@hilal.local";

  test("1. Health Check: Backend API is live and responds 200 OK", async ({ request }) => {
    const res = await request.get(`${API_BASE}/health/live`);
    expect(res.status()).toBe(200);
    const body = await res.text();
    expect(body).toContain("Healthy");
  });

  test("2. Security Guard: Protected Academy endpoints reject unauthenticated access with 401", async ({
    request,
  }) => {
    const protectedEndpoints = [
      "/api/v1/academy/admin/uat/status",
      "/api/v1/academy/enrollments",
      "/api/v1/academy/athletes",
      "/api/v1/academy/sessions",
      "/api/v1/academy/attendance",
      "/api/v1/academy/finance/fees-receivables",
    ];

    for (const endpoint of protectedEndpoints) {
      const res = await request.get(`${API_BASE}${endpoint}`);
      expect(res.status()).toBe(401);
    }
  });

  test("3. Authenticated Journey: Login as uat.tenantadmin and verify converged Academy routes and DB persistence", async ({
    page,
  }) => {
    test.setTimeout(240_000);
    const adminPassword = resolveUatPassword();

    const pageErrors: string[] = [];
    const serverErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(`${err.name}: ${err.message}`));
    page.on("response", (res) => {
      if (res.status() >= 500 && !res.url().includes("favicon")) {
        serverErrors.push(`${res.status()} ${res.request().method()} ${res.url()}`);
      }
    });

    // 3a. Navigate to login
    await page.goto("/login", { waitUntil: "domcontentloaded" });

    const identifierInput = page.locator("#identifier");
    const passwordInput = page.locator("#password");
    await expect(identifierInput).toBeVisible({ timeout: 15_000 });
    await expect(passwordInput).toBeVisible({ timeout: 15_000 });

    await identifierInput.fill(adminEmail);
    await passwordInput.fill(adminPassword);

    const submitBtn = page.locator("form button[type='submit']").first();
    await expect(submitBtn).toBeEnabled({ timeout: 5_000 });
    await submitBtn.click();

    // 3b. Verify login transition (navigated away from /login)
    await page.waitForURL((url) => !url.pathname.includes("/login"), { timeout: 60_000 });
    expect(page.url()).not.toContain("/not-authorized");

    // 3b-2. Navigate to Hub and verify Academy workspace is accessible
    await page.goto("/hub", { waitUntil: "domcontentloaded" });
    const academyHubTile = page
      .locator("button:has-text('Academy'), a:has-text('Academy')")
      .first();
    await expect(academyHubTile).toBeVisible({ timeout: 15_000 });

    // 3c. Navigate to Academy Overview — assessments remains reserved (0 links), while sessions & attendance are active
    await page.goto("/academy", { waitUntil: "domcontentloaded" });
    await waitForPageSettled(page);
    expect(page.url()).toContain("/academy");
    expect(await page.locator("a[href*='/academy/assessments']").count()).toBe(0);

    // 3d. Verify all converged Academy workspace routes load cleanly with zero 404/raw i18n/mock artifacts
    const convergedRoutes = [
      "/academy/programs",
      "/academy/seasons",
      "/academy/setup/sports",
      "/academy/locations",
      "/academy/offerings",
      "/academy/athletes",
      "/academy/trials",
      "/academy/enrollments",
      "/academy/groups",
      "/academy/sessions",
      "/academy/attendance",
      "/academy/fees-receivables",
      "/academy/reports",
    ];

    for (const route of convergedRoutes) {
      await page.goto(route, { waitUntil: "domcontentloaded" });
      await waitForPageSettled(page);
      expect(page.url()).toContain(route);
      expect(page.url()).not.toContain("/not-authorized");
      expect(await page.locator("text=Request failed with status code 404").count()).toBe(0);
      expect(await page.locator("text=academyPrograms.title").count()).toBe(0);
      expect(await page.locator("text=academyOverview.enrollmentCapacity").count()).toBe(0);
      expect(await page.locator("text=Live UAT").count()).toBe(0);
      expect(await page.locator("text=Ahmed Essam").count()).toBe(0);
    }

    // 3e. Verify Athletes safeguarding badges and blank default DOB in wizard
    await page.goto("/academy/athletes", { waitUntil: "domcontentloaded" });
    await waitForPageSettled(page);
    const minorBadges = page.locator(':text-is("Minor"), :text("Minor Child"), :text("قاصر")');
    await expect(minorBadges.first()).toBeVisible({ timeout: 10_000 });
    expect(
      await page.locator(':text("Cleared"), :text("معتمد صحياً")').count(),
    ).toBeGreaterThanOrEqual(1);
    expect(
      await page
        .locator(':text("Pending Clearance"), :text-is("Pending"), :text("بانتظار الفحص الطبي")')
        .count(),
    ).toBeGreaterThanOrEqual(1);

    const addAthleteBtn = page
      .locator("button:has-text('New Athlete'), button:has-text('تسجيل رياضي جديد')")
      .first();
    if (await addAthleteBtn.isVisible()) {
      await addAthleteBtn.click();
      await page.waitForTimeout(300);
      // Advance Step 1 (Minor/Adult selection) to Step 2 where DOB resides
      const nextBtn = page
        .getByRole("dialog")
        .locator("button:has-text('Next'), button:has-text('التالي')")
        .first();
      if (await nextBtn.isVisible().catch(() => false)) {
        await nextBtn.click();
        await page.waitForTimeout(300);
      }
      const dobInput = page.getByRole("dialog").locator("input[type='date']").first();
      await expect(dobInput).toBeVisible();
      expect(await dobInput.inputValue()).toBe("");
      const closeBtn = page
        .locator("button[aria-label='Close dialog'], button[aria-label='Close']")
        .first();
      if (await closeBtn.isVisible()) {
        await closeBtn.click();
      } else {
        await page.keyboard.press("Escape").catch(() => {});
      }
    }

    // 3f. Verify Offerings has no raw GUID inputs
    await page.goto("/academy/offerings", { waitUntil: "domcontentloaded" });
    await waitForPageSettled(page);
    const rawGuidInputs = page.locator(
      "input[name='programId'], input[name='seasonId'], input[name='branchId']",
    );
    expect(await rawGuidInputs.count()).toBe(0);

    // 3g. Verify Enrollments live data + hard reload persistence
    await page.goto("/academy/enrollments", { waitUntil: "domcontentloaded" });
    await waitForPageSettled(page);
    await expect(
      page.locator("main").locator(':text("Tariq"):visible, :text("طارق"):visible').first(),
    ).toBeVisible({
      timeout: 10_000,
    });
    await page.reload({ waitUntil: "domcontentloaded" });
    await waitForPageSettled(page);
    await expect(
      page.locator("main").locator(':text("Tariq"):visible, :text("طارق"):visible').first(),
    ).toBeVisible({
      timeout: 10_000,
    });

    // 3h. Verify Groups live data + hard reload persistence
    await page.goto("/academy/groups", { waitUntil: "domcontentloaded" });
    await waitForPageSettled(page);
    await expect(
      page.locator("main").locator(':text("Falcons"):visible, :text("صقور"):visible').first(),
    ).toBeVisible({
      timeout: 10_000,
    });
    await page.reload({ waitUntil: "domcontentloaded" });
    await waitForPageSettled(page);
    await expect(
      page.locator("main").locator(':text("Falcons"):visible, :text("صقور"):visible').first(),
    ).toBeVisible({
      timeout: 10_000,
    });

    expect(pageErrors).toEqual([]);
    expect(serverErrors).toEqual([]);
  });
});
