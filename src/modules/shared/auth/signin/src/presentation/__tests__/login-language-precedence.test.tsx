import React from "react";
import { cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { STORAGE_KEYS } from "@core/config/storage-keys";

const { mockSetLanguage, mockBrandingState } = vi.hoisted(() => ({
  mockSetLanguage: vi.fn(),
  mockBrandingState: {
    branding: {
      defaultLanguage: "ar",
      governedThemeMode: "light",
      isSafeMode: false,
    } as Record<string, unknown> | null,
  },
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string) => key,
    language: "en" as const,
    direction: "ltr" as const,
    setLanguage: mockSetLanguage,
  }),
}));

vi.mock("@core/hooks/use-module-locales", () => ({
  useModuleLocales: () => undefined,
}));

vi.mock("@core/providers/theme-provider", () => ({
  useTheme: () => ({ resolvedTheme: "light" as const }),
}));

vi.mock("@core/hooks/use-resolved-file-url", () => ({
  useResolvedFileUrl: () => "",
}));

vi.mock("../viewmodels/use-login-viewmodel", () => ({
  useLoginViewModel: () => ({
    hasHydrated: true,
    checkAndRedirect: vi.fn(),
    setTenantId: vi.fn(),
    formData: { staySignedIn: false },
    loginStep: "credentials",
    isLoading: false,
  }),
}));

vi.mock("../viewmodels/useSsoProviders", () => ({
  useSsoProviders: () => ({ providers: [], isLoading: false }),
}));

vi.mock("../viewmodels/useTenantResolution", () => ({
  useTenantResolution: () => ({
    tenantId: "t-1",
    branding: mockBrandingState.branding,
    isResolved: true,
    isLoading: false,
    isTenantExpected: true,
    isApiError: false,
    isNotFound: false,
    retry: vi.fn(),
  }),
  isPlatformDomain: () => false,
}));

vi.mock("../viewmodels/useLoginBrandingTokens", () => ({
  useLoginBrandingTokens: () => ({
    layout: "vault",
    slotConfig: { slots: {} },
    a11y: {},
  }),
}));

vi.mock("../viewmodels/usePreviewMode", () => ({
  usePreviewMode: () => ({ isPreviewMode: false, previewOverrides: null }),
}));

vi.mock("../components/SlotRenderer", () => ({ SlotRenderer: () => null }));
vi.mock("../components/LoginFormRouter", () => ({ LoginFormRouter: () => <div>Form</div> }));
vi.mock("../components/LoginLayoutRouter", () => ({
  LoginLayoutRouter: ({ formContent }: { formContent: React.ReactNode }) => (
    <div>{formContent}</div>
  ),
}));
vi.mock("../components/LoginTopActions", () => ({ LoginTopActions: () => null }));

import { LoginView } from "../views/LoginView";

describe("LoginView explicit language preference precedence (SCRIPE-1115)", () => {
  const storageBacking = new Map<string, string>();

  beforeEach(() => {
    vi.clearAllMocks();
    storageBacking.clear();
    vi.spyOn(window.localStorage, "getItem").mockImplementation(
      (key: string) => storageBacking.get(key) ?? null,
    );
    vi.spyOn(window.localStorage, "setItem").mockImplementation((key: string, val: string) => {
      storageBacking.set(key, val);
    });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("preserves explicit saved scr_lang over tenant typed defaultLanguage", async () => {
    storageBacking.set(STORAGE_KEYS.LANGUAGE, "en");
    render(<LoginView />);

    await waitFor(() => {
      expect(mockSetLanguage).not.toHaveBeenCalled();
    });
  });

  it("applies tenant typed defaultLanguage when no saved scr_lang choice exists", async () => {
    render(<LoginView />);

    await waitFor(() => {
      expect(mockSetLanguage).toHaveBeenCalledWith("ar");
    });
  });
});
