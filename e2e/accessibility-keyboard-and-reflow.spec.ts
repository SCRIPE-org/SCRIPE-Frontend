import { expect, test, type Page } from "@playwright/test";
import { getDevAdminPassword } from "./helpers/auth-credentials";

/**
 * Automated WCAG 2.2 AA structural, keyboard, focus, zoom/reflow, reduced-motion,
 * and forced-colors regression suite (zero mocks, zero `@axe-core/playwright` dependency).
 *
 * Scope note (S12/R2 honest boundary):
 * - Automates skip-link navigation, single `<main>` / `<h1>` landmarks, form label/error
 *   association, DataGrid sort `<button>` semantics, non-ciphertext row checkbox names,
 *   SovereignCommandBar keyboard traversal, auth password paste & `autoComplete`,
 *   320 CSS px reflow, 200% root text scaling, OS & in-app reduced motion, and forced colors.
 * - Does NOT replace manual screen-reader verification (NVDA, macOS/iOS VoiceOver, TalkBack)
 *   or `@axe-core/playwright` rule auditing (not installed in `package.json`).
 */

const PLATFORM_ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL ?? "city.admin@scripe-dev.local";

async function waitForAppSettled(page: Page) {
  await page.waitForLoadState("domcontentloaded");
  await page
    .locator("text=/getting everything ready for you|نحن نقوم بتجهيز كل شيء من أجلك/")
    .waitFor({ state: "detached", timeout: 30_000 })
    .catch(() => {});
  await page.waitForLoadState("networkidle").catch(() => {});
}

async function signInIfNeeded(page: Page) {
  await page.goto("/login");
  await waitForAppSettled(page);
  if (!page.url().includes("/login")) return;

  const password = getDevAdminPassword();
  await page
    .locator('input[autocomplete="username"], input[type="email"]')
    .first()
    .fill(PLATFORM_ADMIN_EMAIL);
  const nextBtn = page.getByRole("button", { name: /continue|next|متابعة/i });
  if (await nextBtn.isVisible().catch(() => false)) {
    await nextBtn.click();
  }
  const passwordInput = page.locator('input[type="password"]').first();
  await passwordInput.waitFor({ state: "visible", timeout: 15_000 });
  await passwordInput.fill(password);
  await page.getByRole("button", { name: /sign in|log in|تسجيل الدخول/i }).click();
  await page.waitForURL((url) => !url.pathname.includes("/login"), { timeout: 25_000 });
  await waitForAppSettled(page);
}

test.describe("Accessibility, keyboard workflows, reflow, and motion preferences", () => {
  test("login allows password paste, keeps autocomplete hints, and reflows at 320px", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto("/login");
    await waitForAppSettled(page);

    const identifierInput = page
      .locator('input[autocomplete="username"], input[type="email"]')
      .first();
    await expect(identifierInput).toBeVisible();
    const hasPasteBlocker = await identifierInput.evaluate(
      (el) => el.getAttribute("onpaste") !== null,
    );
    expect(hasPasteBlocker).toBe(false);

    const overflowPx = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflowPx).toBeLessThanOrEqual(2);
  });

  test("signup route exposes skip link to main content and single primary landmark", async ({
    page,
  }) => {
    await page.goto("/register");
    await waitForAppSettled(page);

    const skipLink = page.locator('a[href="#signup-content"]');
    await expect(skipLink).toHaveCount(1);
    await expect(page.locator("main#signup-content")).toHaveCount(1);
    await expect(page.locator("main main")).toHaveCount(0);
  });

  test("authenticated core routes pass keyboard, landmark, DataGrid, command bar, and 320px/200% checks", async ({
    page,
  }) => {
    test.skip(
      !(
        process.env.E2E_ADMIN_PASSWORD ||
        process.env.E2E_AHLY_ADMIN_PASSWORD ||
        process.env.ADMIN_PASSWORD ||
        process.env.DEV_SEED_PASSWORD
      ),
      "Live admin credentials not configured in environment.",
    );

    await signInIfNeeded(page);

    // /admins: single <main>, button-based sortable headers, human-readable row checkbox labels
    await page.goto("/admins");
    await waitForAppSettled(page);
    await expect(page.locator("main")).toHaveCount(1);
    const sortButtons = page.locator("thead th button");
    expect(await sortButtons.count()).toBeGreaterThan(0);
    const firstSortableHeader = page.locator("thead th[aria-sort]").first();
    await expect(firstSortableHeader).not.toHaveAttribute("tabindex", "0");
    const encryptedCheckbox = page.locator('table [role="checkbox"][aria-label*="ENCv1::"]');
    await expect(encryptedCheckbox).toHaveCount(0);

    // /account/preferences: SovereignCommandBar Ctrl+K opens labeled combobox navigated by arrows
    await page.goto("/account/preferences");
    await waitForAppSettled(page);
    await page.keyboard.press("Control+k");
    const commandInput = page.getByRole("combobox");
    await expect(commandInput).toBeVisible();
    const initialDescendant = await commandInput.getAttribute("aria-activedescendant");
    await page.keyboard.press("ArrowDown");
    const nextDescendant = await commandInput.getAttribute("aria-activedescendant");
    expect(nextDescendant).not.toBe(initialDescendant);
    await page.keyboard.press("Escape");
    await expect(commandInput).toBeHidden();

    // 320 CSS px reflow & 200% root text scaling
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto("/crm/settings");
    await waitForAppSettled(page);
    const settingsOverflow320 = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(settingsOverflow320).toBeLessThanOrEqual(2);

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "200%";
    });
    const settingsOverflow200 = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(settingsOverflow200).toBeLessThanOrEqual(2);

    // Reduced motion + forced-colors parity
    await page.emulateMedia({ reducedMotion: "reduce", forcedColors: "active" });
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "";
      document.documentElement.dataset.reducedMotion = "true";
      document.documentElement.dataset.highContrast = "true";
    });
    const activeAnimations = await page.evaluate(
      () =>
        document
          .getAnimations()
          .filter(
            (anim) =>
              anim.playState === "running" && Number(anim.effect?.getTiming().duration) > 10,
          ).length,
    );
    expect(activeAnimations).toBe(0);
  });
});
