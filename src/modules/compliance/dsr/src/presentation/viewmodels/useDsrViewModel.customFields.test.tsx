import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import {
  registerCustomFieldsExtension,
  type CustomFieldsExtensionApi,
} from "@core/crud/customFieldsExtension";

const { mockSubmit, mockSuccessToast, mockErrorToast, mockUseAppStore } = vi.hoisted(() => {
  const mockAppState = {
    tenantCode: "test-tenant",
    restrictedFields: {} as Record<string, string[]>,
    permissions: new Set<string>(),
  };
  const mockUseAppStore = Object.assign(
    (selector?: (state: typeof mockAppState) => unknown) =>
      typeof selector === "function" ? selector(mockAppState) : mockAppState,
    { getState: () => mockAppState },
  );
  return {
    mockSubmit: vi.fn(),
    mockSuccessToast: vi.fn(),
    mockErrorToast: vi.fn(),
    mockUseAppStore,
  };
});

vi.mock("@core/routing/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ t: (key: string) => key }),
}));

vi.mock("@core/hooks/use-enhanced-toast", () => ({
  useEnhancedToast: () => ({ success: mockSuccessToast, error: mockErrorToast }),
}));

vi.mock("@core/hooks/use-permissions", () => ({
  usePermissions: () => ({
    hasPermission: (key: string) => mockUseAppStore.getState().permissions.has(key),
  }),
}));

vi.mock("@core/store/useAppStore", () => ({
  useAppStore: mockUseAppStore,
}));

vi.mock("@modules/compliance/di", () => ({
  complianceContainer: {
    dsrRepository: {
      submit: mockSubmit,
      getAll: vi.fn().mockResolvedValue({ items: [], totalCount: 0 }),
      review: vi.fn(),
      cancel: vi.fn(),
    },
  },
}));

import { useDsrViewModel, DSR_ENTITY_TYPE_KEY } from "./useDsrViewModel";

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

const SUBMIT_DATA = {
  requestType: "Export",
  regulationCode: "GDPR",
  subjectEmail: "subject@example.com",
  requesterNotes: "",
};

const REGULATION_FIELD = {
  name: "__cf__severity",
  label: "Severity",
  type: "select" as const,
  section: "Custom Fields",
  options: [
    { value: "Low", label: "Low" },
    { value: "High", label: "High" },
  ],
};

describe("useDsrViewModel + custom fields", () => {
  beforeEach(() => {
    mockUseAppStore.getState().restrictedFields = {};
    mockUseAppStore.getState().permissions = new Set([
      "compliance_dsr.view",
      "compliance_dsr.create",
      "compliance_dsr.update",
    ]);
    mockSubmit.mockReset();
    mockSuccessToast.mockClear();
    mockErrorToast.mockClear();
  });

  it.each(["compliance_dsr.update", "compliance_dsr.view"])(
    "keeps the base DSR submission independent when %s is absent",
    async (missing) => {
      mockUseAppStore.getState().permissions.delete(missing);
      mockSubmit.mockResolvedValue("new-dsr-id");
      const extension = registerFakeCustomFieldsExtension({
        getFormFields: vi.fn().mockResolvedValue([PRIORITY_FIELD]),
      });
      const { result } = renderHook(() => useDsrViewModel(), { wrapper });
      await waitFor(() => expect(result.current.customFieldsLoading).toBe(false));

      expect(result.current.canCreate).toBe(true);
      expect(result.current.getConfigBase().entityTypeKey).toBe(
        missing === "compliance_dsr.view" ? undefined : DSR_ENTITY_TYPE_KEY,
      );
      await act(async () => result.current.handleSubmit(SUBMIT_DATA));
      expect(mockSubmit).toHaveBeenCalledTimes(1);
      expect(extension.saveValues).not.toHaveBeenCalled();
      expect(extension.getFormFields).not.toHaveBeenCalled();
      expect(result.current.customFieldConfigs).toEqual([]);
    },
  );

  it("does not grant DSR creation to a custom-field editor", () => {
    mockUseAppStore.getState().permissions.delete("compliance_dsr.create");
    const extension = registerFakeCustomFieldsExtension();
    const { result } = renderHook(() => useDsrViewModel(), { wrapper });
    expect(result.current.canCreate).toBe(false);
    expect(extension.getFormFields).not.toHaveBeenCalled();
  });

  it("omits hidden defaults and untouched nulls, retaining only editable keys", async () => {
    mockUseAppStore.getState().restrictedFields = {
      COMPLIANCE_DSR: ["internal"],
      ComplianceDsr: [" CF: reviewer "],
      compliance: ["AuDiT"],
      compliance_data_inventory: ["priority"],
    };
    mockSubmit.mockResolvedValue("new-dsr-id");
    const extension = registerFakeCustomFieldsExtension({
      getFormFields: vi
        .fn()
        .mockResolvedValue([
          PRIORITY_FIELD,
          { ...PRIORITY_FIELD, name: "__cf__internal", defaultValue: "hidden" },
          { ...PRIORITY_FIELD, name: "__cf__reviewer" },
          { ...PRIORITY_FIELD, name: "__cf__audit" },
        ]),
    });
    const { result } = renderHook(() => useDsrViewModel(), { wrapper });
    await waitFor(() => expect(result.current.customFieldsLoading).toBe(false));
    act(() => {
      result.current.updateCustomFieldValue("__cf__priority", "High");
      result.current.updateCustomFieldValue("__cf__audit", "stale");
    });
    expect(result.current.customFieldValues).toEqual({ __cf__priority: "High" });
    await act(async () => result.current.handleSubmit(SUBMIT_DATA));

    expect(extension.saveValues).toHaveBeenCalledWith(DSR_ENTITY_TYPE_KEY, "new-dsr-id", {
      priority: "High",
    });
    expect(result.current.customFieldConfigs).toEqual([PRIORITY_FIELD]);
    expect(result.current.getConfigBase().customTableProps?.restrictedFields).toEqual(
      expect.arrayContaining(["internal", "cf:reviewer", "audit"]),
    );
  });

  it("drops a draft from the dialog and the request if the field becomes restricted", async () => {
    mockSubmit.mockResolvedValue("new-dsr-id");
    const extension = registerFakeCustomFieldsExtension({
      getFormFields: vi.fn().mockResolvedValue([PRIORITY_FIELD]),
    });
    const { result, rerender } = renderHook(() => useDsrViewModel(), { wrapper });
    await waitFor(() => expect(result.current.customFieldConfigs).toEqual([PRIORITY_FIELD]));
    act(() => result.current.updateCustomFieldValue("__cf__priority", "High"));
    mockUseAppStore.getState().restrictedFields = { compliance_dsr: ["cf:priority"] };
    rerender();
    expect(result.current.customFieldConfigs).toEqual([]);
    expect(result.current.customFieldValues).toEqual({});
    await act(async () => result.current.handleSubmit(SUBMIT_DATA));
    expect(mockSubmit).toHaveBeenCalledTimes(1);
    expect(extension.saveValues).not.toHaveBeenCalled();
  });

  it("fetches custom field definitions with no ownerId (DSR has no edit form)", async () => {
    const extension = registerFakeCustomFieldsExtension({
      getFormFields: vi.fn().mockResolvedValue([PRIORITY_FIELD]),
    });

    const { result } = renderHook(() => useDsrViewModel(), { wrapper });

    await waitFor(() => expect(result.current.customFieldConfigs).toEqual([PRIORITY_FIELD]));
    expect(extension.getFormFields).toHaveBeenCalledWith(DSR_ENTITY_TYPE_KEY, undefined);
  });

  it("saves custom field values after a successful submit, keyed by the new DSR id, and only then toasts success", async () => {
    mockSubmit.mockResolvedValue("new-dsr-id");
    const extension = registerFakeCustomFieldsExtension({
      getFormFields: vi.fn().mockResolvedValue([PRIORITY_FIELD]),
    });

    const { result } = renderHook(() => useDsrViewModel(), { wrapper });
    await waitFor(() => expect(result.current.customFieldConfigs).toEqual([PRIORITY_FIELD]));

    act(() => {
      result.current.updateCustomFieldValue("__cf__priority", "High");
    });

    await act(async () => {
      await result.current.handleSubmit(SUBMIT_DATA);
    });

    expect(mockSubmit).toHaveBeenCalled();
    expect(extension.saveValues).toHaveBeenCalledWith(DSR_ENTITY_TYPE_KEY, "new-dsr-id", {
      priority: "High",
    });
    expect(mockSuccessToast).toHaveBeenCalledWith({ title: "compliance.dsrSubmitted" });
  });

  it("sends null instead of an empty string when a custom field is cleared", async () => {
    mockSubmit.mockResolvedValue("new-dsr-id");
    const extension = registerFakeCustomFieldsExtension({
      getFormFields: vi.fn().mockResolvedValue([PRIORITY_FIELD]),
    });

    const { result } = renderHook(() => useDsrViewModel(), { wrapper });
    await waitFor(() => expect(result.current.customFieldConfigs).toEqual([PRIORITY_FIELD]));

    act(() => {
      result.current.updateCustomFieldValue("__cf__priority", "High");
      result.current.updateCustomFieldValue("__cf__priority", "");
    });

    await act(async () => {
      await result.current.handleSubmit(SUBMIT_DATA);
    });

    expect(extension.saveValues).toHaveBeenCalledWith(DSR_ENTITY_TYPE_KEY, "new-dsr-id", {
      priority: null,
    });
  });

  it("does not call saveValues and still toasts success when there are no custom field definitions", async () => {
    mockSubmit.mockResolvedValue("new-dsr-id");
    const extension = registerFakeCustomFieldsExtension({
      getFormFields: vi.fn().mockResolvedValue([]),
    });

    const { result } = renderHook(() => useDsrViewModel(), { wrapper });
    await waitFor(() => expect(result.current.customFieldsLoading).toBe(false));

    await act(async () => {
      await result.current.handleSubmit(SUBMIT_DATA);
    });

    expect(extension.saveValues).not.toHaveBeenCalled();
    expect(mockSuccessToast).toHaveBeenCalledWith({ title: "compliance.dsrSubmitted" });
  });

  it("does not toast the submitted success message and rejects when saving custom field values fails after submit succeeds", async () => {
    mockSubmit.mockResolvedValue("new-dsr-id");
    const extension = registerFakeCustomFieldsExtension({
      getFormFields: vi.fn().mockResolvedValue([PRIORITY_FIELD]),
      saveValues: vi.fn().mockRejectedValue(new Error("boom")),
    });

    const { result } = renderHook(() => useDsrViewModel(), { wrapper });
    await waitFor(() => expect(result.current.customFieldConfigs).toEqual([PRIORITY_FIELD]));

    act(() => {
      result.current.updateCustomFieldValue("__cf__priority", "High");
    });

    await expect(
      act(async () => {
        await result.current.handleSubmit(SUBMIT_DATA);
      }),
    ).rejects.toThrow("boom");

    expect(mockSubmit).toHaveBeenCalled();
    expect(extension.saveValues).toHaveBeenCalled();
    expect(mockSuccessToast).not.toHaveBeenCalled();
    expect(mockErrorToast).toHaveBeenCalledWith(
      expect.objectContaining({ title: "compliance.customFieldsSaveError" }),
    );
  });

  // Final whole-branch review, I3 follow-up: D5's client-side Select
  // validation (validateSelectCustomFieldValue, wired in via
  // assertSelectCustomFieldValuesValid) must actually block this site's
  // real save flow too, not just WebhookForm's -- a differently-cased value
  // against a real configured option ("low" vs "Low") is the backend's own
  // ordinal/case-sensitive rejection case, reproduced client-side, before
  // any round trip.
  it("rejects a differently-cased Select value and blocks the save before ever calling saveValues (D5)", async () => {
    mockSubmit.mockResolvedValue("new-dsr-id");
    const extension = registerFakeCustomFieldsExtension({
      getFormFields: vi.fn().mockResolvedValue([REGULATION_FIELD]),
    });

    const { result } = renderHook(() => useDsrViewModel(), { wrapper });
    await waitFor(() => expect(result.current.customFieldConfigs).toEqual([REGULATION_FIELD]));

    act(() => {
      // Lower-cased against the real configured "Low" -- same
      // ordinal-mismatch case D5's own test file pins.
      result.current.updateCustomFieldValue("__cf__severity", "low");
    });

    // handleSubmit re-throws after toasting (same as any other custom-field
    // save failure here -- see the "rejects" test above) so SubmitDsrModal
    // knows to stay open with what the user typed.
    await expect(
      act(async () => {
        await result.current.handleSubmit(SUBMIT_DATA);
      }),
    ).rejects.toThrow();

    // The DSR itself still gets created (a separate mutation) -- but the
    // custom-field value never reaches the API at all.
    expect(mockSubmit).toHaveBeenCalled();
    expect(extension.saveValues).not.toHaveBeenCalled();
    expect(mockSuccessToast).not.toHaveBeenCalled();
    // The identity-mocked `t` above returns the raw key -- proves the
    // SPECIFIC D5 message reached the toast, not the generic
    // "customFieldsSaveError" fallback every other save failure gets.
    expect(mockErrorToast).toHaveBeenCalledWith(
      expect.objectContaining({ title: "customField.values.selectInvalidOption" }),
    );
  });

  it("does not attempt a custom-field save when the DSR submit itself fails", async () => {
    mockSubmit.mockRejectedValue(new Error("network down"));
    const extension = registerFakeCustomFieldsExtension({
      getFormFields: vi.fn().mockResolvedValue([PRIORITY_FIELD]),
    });

    const { result } = renderHook(() => useDsrViewModel(), { wrapper });
    await waitFor(() => expect(result.current.customFieldConfigs).toEqual([PRIORITY_FIELD]));

    await expect(
      act(async () => {
        await result.current.handleSubmit(SUBMIT_DATA);
      }),
    ).rejects.toThrow("network down");

    expect(extension.saveValues).not.toHaveBeenCalled();
    expect(mockSuccessToast).not.toHaveBeenCalled();
  });
});
