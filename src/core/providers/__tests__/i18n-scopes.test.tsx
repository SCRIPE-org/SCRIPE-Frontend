import { act, cleanup, render, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider, useI18n, type Language } from "../i18n-provider";

vi.mock("@core/locales/module-registry", () => {
  throw new Error("Public authentication must work without importing workspace dictionaries");
});

const authKeys = [
  "auth.loginButton",
  "auth.forgotPasswordTitle",
  "auth.resetPassword",
  "auth.accountSetup.invalidTitle",
  "tenantStatus.suspendedTitle",
  "signup.discovery.seePlans",
  "signup.finalize.processing",
  "notAuthorized.title",
];

describe("First-render translations by shell", () => {
  afterEach(cleanup);

  it.each(["en", "ar"] as const)("resolves auth labels immediately in %s", (language) => {
    const opposite: Language = language === "en" ? "ar" : "en";
    const { result } = renderHook(() => useI18n(), {
      wrapper: ({ children }) => (
        <I18nProvider initialLanguage={language} isolatedPreview>
          {children}
        </I18nProvider>
      ),
    });
    const initial = authKeys.map((key) => result.current.t(key));
    expect(result.current.direction).toBe(language === "ar" ? "rtl" : "ltr");
    act(() => result.current.setLanguage(opposite));
    expect(result.current.direction).toBe(opposite === "ar" ? "rtl" : "ltr");
    authKeys.forEach((key, i) => {
      expect(initial[i]).not.toBe(key);
      expect(result.current.t(key)).not.toBe(key);
      expect(result.current.t(key)).not.toBe(initial[i]);
    });
  });

  it("preserves selected language and mounted state when the workspace dictionaries arrive", () => {
    const workspace = [
      {
        en: { crm: { tabs: { overview: "Overview" } } },
        ar: { crm: { tabs: { overview: "نظرة عامة" } } },
      },
    ];
    let current!: ReturnType<typeof useI18n>;
    function Probe() {
      current = useI18n();
      return null;
    }
    const tree = (ready: boolean) => (
      <I18nProvider isolatedPreview locales={ready ? workspace : undefined}>
        <Probe />
      </I18nProvider>
    );
    const view = render(tree(false));
    act(() => current.setLanguage("ar"));
    view.rerender(tree(true));
    expect(current.direction).toBe("rtl");
    expect(current.t("crm.tabs.overview")).toBe("نظرة عامة");
    view.rerender(tree(false));
    expect(current.language).toBe("ar");
    expect(current.t("auth.loginButton")).not.toBe("auth.loginButton");
  });

  it("does not leak a registered override into other provider instances", () => {
    const first = renderHook(() => useI18n(), { wrapper: I18nProvider });
    const second = renderHook(() => useI18n(), { wrapper: I18nProvider });
    const original = second.result.current.t("auth.loginButton");
    act(() => first.result.current.registerBothLanguages({ auth: { loginButton: "Test" } }, {}));
    expect(first.result.current.t("auth.loginButton")).toBe("Test");
    expect(second.result.current.t("auth.loginButton")).toBe(original);
  });
});
