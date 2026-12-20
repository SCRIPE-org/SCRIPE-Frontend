// useStudioViewModel + custom fields (SaveAsThemeModal's real save flow) --
// Final whole-branch review, I3 follow-up.
//
// This site had NO viewmodel-level test coverage before this task --
// SaveAsThemeModal.customfields.test.tsx (Wave 2 Step 2.2, Task 11) only
// ever renders the presentational SaveAsThemeModal component directly with
// a mocked `onSaveTheme` prop, so it never exercises useStudioViewModel's
// own real saveTheme/saveThemeCustomFieldValues save flow -- the actual
// place D5's client-side Select validation had to be wired in. This file
// mirrors the renderHook pattern already established by
// useWebhookFormViewModel.customFields.test.tsx / useLeadsViewModel /
// useDsrViewModel / useTemplateFormViewModel, scoped to just the
// saveTheme/custom-fields surface (useStudioViewModel itself is a large,
// multi-concern hook -- the branding query below is mocked to settle
// immediately via its own internal try/catch -> null fallback, exactly the
// same minimal-mock shape every other real caller of this hook already
// tolerates on a fresh/unbranded tenant).
import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import {
  registerCustomFieldsExtension,
  type CustomFieldsExtensionApi,
} from "@core/crud/customFieldsExtension";

const { mockGetMyBranding, mockSuccessToast, mockErrorToast } = vi.hoisted(() => ({
  mockGetMyBranding: vi.fn(),
  mockSuccessToast: vi.fn(),
  mockErrorToast: vi.fn(),
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ t: (key: string) => key, language: "en" }),
}));

vi.mock("@core/hooks/use-enhanced-toast", () => ({
  useEnhancedToast: () => ({ success: mockSuccessToast, error: mockErrorToast }),
}));

vi.mock("@modules/customization/di", () => ({
  customizationContainer: {
    // Rejected on purpose -- useStudioViewModel's own brandingQuery wraps
    // this in a try/catch that resolves to `null` on failure, the same
    // "no branding saved yet" state a fresh tenant would show.
    customizationRepository: {
      getMyBranding: mockGetMyBranding,
    },
  },
}));

import { useStudioViewModel, THEME_ENTITY_TYPE_KEY } from "./useStudioViewModel";

function wrapper({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

function registerFakeCustomFieldsExtension(
  overrides: Partial<CustomFieldsExtensionApi> = {},
): CustomFieldsExtensionApi {
  const fake: CustomFieldsExtensionApi = {
    getFormFields: vi.fn().mockResolvedValue([]),
    saveValues: vi.fn().mockResolvedValue(undefined),
    getBulkColumnValues: vi.fn().mockResolvedValue({ columns: [], valuesByOwnerId: {} }),
    InlineAddTrigger: () => null,
    ...overrides,
  };
  registerCustomFieldsExtension(fake);
  return fake;
}

const PRIORITY_FIELD = {
  name: "__cf__priority",
  label: "Priority",
  type: "text" as const,
  section: "Custom Fields",
};

const MOOD_FIELD = {
  name: "__cf__mood",
  label: "Mood",
  type: "select" as const,
  section: "Custom Fields",
  options: [
    { value: "Bold", label: "Bold" },
    { value: "Calm", label: "Calm" },
  ],
};

const THEME_INPUT = {
  name: "My Theme",
  slug: "my-theme",
  category: "corporate",
  accentColor: "#6366f1",
  themeDataJson: "{}",
};

describe("useStudioViewModel + custom fields (saveTheme)", () => {
  beforeEach(() => {
    mockGetMyBranding.mockReset().mockRejectedValue(new Error("no branding yet"));
    mockSuccessToast.mockClear();
    mockErrorToast.mockClear();
  });

  it("fetches theme custom field definitions with no ownerId (SaveAsThemeModal is create-only)", async () => {
    const extension = registerFakeCustomFieldsExtension({
      getFormFields: vi.fn().mockResolvedValue([PRIORITY_FIELD]),
    });

    const { result } = renderHook(() => useStudioViewModel(), { wrapper });

    await waitFor(() => expect(result.current.themeCustomFieldConfigs).toEqual([PRIORITY_FIELD]));
    expect(extension.getFormFields).toHaveBeenCalledWith(THEME_ENTITY_TYPE_KEY, undefined);
  });

  it("fails closed when saving a theme because the theme marketplace is retired (UX-DEC-07-D / SCRIPE-825)", async () => {
    const extension = registerFakeCustomFieldsExtension({
      getFormFields: vi.fn().mockResolvedValue([MOOD_FIELD]),
    });

    const { result } = renderHook(() => useStudioViewModel(), { wrapper });
    await waitFor(() => expect(result.current.themeCustomFieldConfigs).toEqual([MOOD_FIELD]));

    act(() => {
      result.current.updateThemeCustomFieldValue("__cf__mood", "Bold");
    });

    await expect(
      act(async () => {
        await result.current.saveTheme(THEME_INPUT);
      }),
    ).rejects.toThrow("Theme marketplace creation is retired");

    expect(extension.saveValues).not.toHaveBeenCalled();
    expect(mockSuccessToast).not.toHaveBeenCalled();
    expect(mockErrorToast).toHaveBeenCalledWith(
      expect.objectContaining({ title: "studio.saveTheme.failed" }),
    );
  });
});
