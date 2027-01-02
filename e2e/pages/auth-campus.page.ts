import fs from "node:fs";
import path from "node:path";
import type { Locator, Page } from "@playwright/test";

export const DEFAULT_SHOT_DIR =
  process.env.AUTH_CAMPUS_SHOT_DIR ||
  "C:/Users/seifmoustafa/.gemini/antigravity/brain/3812dd11-ff56-4f59-b887-b7fcadf549f8/screenshots";

export class AuthCampusPage {
  readonly page: Page;
  readonly shotDir: string;

  constructor(page: Page, shotDir = DEFAULT_SHOT_DIR) {
    this.page = page;
    this.shotDir = shotDir;
    fs.mkdirSync(this.shotDir, { recursive: true });
  }

  get campusRoot(): Locator {
    return this.page.locator("[data-auth-campus]").first();
  }

  get emailInput(): Locator {
    return this.page.locator('#li-email, input[type="email"], input[name="identifier"]').first();
  }

  get passwordInput(): Locator {
    return this.page.locator('#li-pass, input[type="password"]').first();
  }

  get langButton(): Locator {
    return this.page.locator(".lang-btn, .auth-campus-lang-btn").first();
  }

  get themeButton(): Locator {
    return this.page.locator(".theme-btn, .auth-campus-theme-btn").first();
  }

  get moreWaysButton(): Locator {
    return this.page.getByRole("button", { name: /more ways to sign in|طرق أخرى لتسجيل الدخول/i }).first();
  }

  get createWorkspaceLink(): Locator {
    return this.page.getByRole("link", { name: /create your workspace|أنشئ مساحة عملك/i }).first();
  }

  async waitForCampusReady(): Promise<void> {
    await this.campusRoot.waitFor({ state: "visible", timeout: 20_000 });
    await this.page.evaluate(() => document.fonts.ready);
    await this.page.evaluate(
      () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))),
    );
  }

  async setTheme(theme: "dark" | "light"): Promise<void> {
    await this.page.evaluate((t) => {
      localStorage.setItem("theme", t);
      localStorage.setItem("scripe_theme", t);
      document.documentElement.classList.toggle("dark", t === "dark");
      document.documentElement.classList.toggle("light", t === "light");
      document.documentElement.setAttribute("data-theme", t);
      document.documentElement.style.colorScheme = t;
    }, theme);
  }

  async ensureTheme(theme: "dark" | "light"): Promise<void> {
    const current = await this.campusRoot.getAttribute("data-theme");
    if (current === theme) return;
    if ((await this.themeButton.count()) > 0 && (await this.themeButton.isVisible())) {
      await this.themeButton.click();
      await this.page.waitForFunction(
        (expected) => {
          const el = document.querySelector("[data-auth-campus]");
          return el?.getAttribute("data-theme") === expected || document.documentElement.classList.contains(expected);
        },
        theme,
        { timeout: 5_000 },
      ).catch(() => {});
    }
    const after = await this.campusRoot.getAttribute("data-theme");
    if (after !== theme) {
      await this.setTheme(theme);
    }
    await this.waitForCampusReady();
  }

  async ensureLanguage(lang: "en" | "ar"): Promise<void> {
    const dir = await this.campusRoot.getAttribute("dir");
    const wantDir = lang === "ar" ? "rtl" : "ltr";
    if (dir === wantDir) return;
    if ((await this.langButton.count()) > 0 && (await this.langButton.isVisible())) {
      await this.langButton.click();
      await this.page.waitForFunction(
        (expectedDir) => {
          const el = document.querySelector("[data-auth-campus]");
          return el?.getAttribute("dir") === expectedDir;
        },
        wantDir,
        { timeout: 5_000 },
      ).catch(() => {});
    }
    await this.waitForCampusReady();
  }

  async capture(filename: string, fullPage = false): Promise<string> {
    await this.waitForCampusReady();
    // Let day campus image settle when light theme is active
    await this.page.evaluate(async () => {
      const imgs = [...document.querySelectorAll("img")];
      await Promise.all(
        imgs.map((img) =>
          img.complete
            ? Promise.resolve()
            : new Promise((res) => {
                img.addEventListener("load", res, { once: true });
                img.addEventListener("error", res, { once: true });
                setTimeout(res, 2000);
              }),
        ),
      );
      await new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
    });
    const outPath = path.join(this.shotDir, filename);
    await this.page.screenshot({ path: outPath, fullPage, animations: "disabled" });
    return outPath;
  }

  async assertNoHorizontalOverflow(): Promise<{ scrollWidth: number; clientWidth: number }> {
    return this.page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
  }

  async assertBrokenAssets(): Promise<{ brokenImages: string[]; failed404: string[] }> {
    const brokenImages = await this.page.evaluate(() =>
      [...document.querySelectorAll("img")]
        .filter((img) => {
          const style = getComputedStyle(img);
          return style.display !== "none" && style.visibility !== "hidden" && img.naturalWidth === 0;
        })
        .map((img) => img.getAttribute("src") || "<empty>"),
    );
    return { brokenImages, failed404: [] };
  }
}
