import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom";
import { AccountPreferencesView } from "../AccountPreferencesView";
import { useSovereignPreferencesSlice } from "../../viewmodels/useSovereignWorkstationSlicesViewModel";

if (typeof (globalThis as Record<string, unknown>).ResizeObserver === "undefined") {
  (globalThis as Record<string, unknown>).ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

if (typeof Element.prototype.scrollIntoView !== "function") {
  Element.prototype.scrollIntoView = () => {};
}

const mockState = vi.hoisted(() => ({
  isImpersonating: false,
  tenantScope: "tenant:944caec0-1111-2222-3333-444455556666",
  preferences: {
    rowVersion: "rv-1",
    recordDisplay: {
      global: { viewMode: "side_sheet", editMode: "dialog" },
      registries: { "crm.leads": { viewMode: "split_view", editMode: "inherit" } },
    },
  } as Record<string, unknown>,
  patchRecordDisplayPreferences: vi.fn(),
  repoPatchRecordDisplayPreferences: vi.fn(),
  toastWarning: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock("@core/ui/sileo-toast", () => ({
  toast: {
    warning: (...args: unknown[]) => mockState.toastWarning(...args),
    error: (...args: unknown[]) => mockState.toastError(...args),
    success: vi.fn(),
    rich: vi.fn(),
  },
  resolveRtlPosition: (pos: string) => pos,
}));

vi.mock("@core/ui/select", () => ({
  Select: ({
    value,
    disabled,
    onValueChange,
    children,
  }: {
    value: string;
    disabled?: boolean;
    onValueChange: (val: string) => void;
    children: React.ReactNode;
  }) => {
    const triggerProps = React.Children.toArray(children)
      .filter(React.isValidElement)
      .find((child) => (child.props as { "data-testid"?: string })["data-testid"]);
    const testId = triggerProps
      ? (triggerProps.props as { "data-testid"?: string })["data-testid"]
      : undefined;
    return (
      <select
        data-testid={testId}
        value={value}
        disabled={disabled}
        onChange={(e) => onValueChange(e.target.value)}
      >
        <option value="adaptive">adaptive</option>
        <option value="full_page">full_page</option>
        <option value="side_sheet">side_sheet</option>
        <option value="split_view">split_view</option>
        <option value="expanded_row">expanded_row</option>
        <option value="dialog">dialog</option>
      </select>
    );
  },
  SelectContent: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  SelectItem: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  SelectTrigger: () => null,
  SelectValue: () => null,
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    language: "en",
    direction: "ltr",
    setLanguage: vi.fn(),
    t: (key: string, params?: Record<string, string | number>) =>
      params?.defaultValue !== undefined ? String(params.defaultValue) : key,
  }),
}));

vi.mock("@core/providers/settings-provider", () => ({
  useSettings: () => ({
    buttonStyle: "default",
    borderRadius: "default",
    animationLevel: "default",
    inputStyle: "default",
  }),
}));

vi.mock("@core/hooks/use-auth-bridge", () => ({
  useCoreImpersonation: () => ({
    isImpersonating: mockState.isImpersonating,
  }),
}));

vi.mock("@core/hooks/useAdminContext", () => ({
  useAdminContext: () => ({
    contextType: "tenant",
    isPlatform: false,
    isTenant: true,
    isImpersonating: mockState.isImpersonating,
    activeTenantId: "944caec0-1111-2222-3333-444455556666",
    activeTenantName: "Al-Ahly SC",
    isHydrated: true,
  }),
}));

vi.mock("@core/hooks/use-active-tenant-scope", () => ({
  useActiveTenantScopeKey: () => mockState.tenantScope,
}));

vi.mock("@core/providers/tenant-context-provider", () => ({
  useOptionalTenantContext: () => null,
  useCurrentTenantId: () => "944caec0-1111-2222-3333-444455556666",
}));

vi.mock("@core/providers/workspace-provider", () => ({
  useWorkspace: () => ({ workspaceGroups: [] }),
}));

vi.mock("@core/providers/navigation-provider", () => ({
  useOptionalNavigation: () => ({ refreshNavigation: vi.fn() }),
}));

vi.mock("@modules/profile/di", () => ({
  container: {
    sovereignAccountRepository: {
      getPreferences: vi.fn().mockResolvedValue({ rowVersion: "rv-1" }),
      updatePreferences: vi.fn(),
      patchRecordDisplayPreferences: (...args: unknown[]) =>
        mockState.repoPatchRecordDisplayPreferences(...args),
    },
  },
}));

vi.mock("../../viewmodels/useSovereignAccountSlicesViewModel", () => ({
  useAccountContextSliceViewModel: () => ({
    accountContext: undefined,
    isLoadingContext: false,
    isFetchingContext: false,
    isContextError: false,
    contextError: null,
    refetchContext: vi.fn(),
  }),
}));

vi.mock("../../viewmodels/useStartupLandingCatalogViewModel", () => ({
  useStartupLandingCatalogViewModel: () => ({ catalog: null, isLoading: false }),
}));

vi.mock("../../viewmodels/useWorkspaceStartPagesViewModel", () => ({
  useWorkspaceStartPagesViewModel: () => ({
    mutatingWorkspaceKey: null,
    setWorkspaceStartPage: vi.fn(),
    resetWorkspaceStartPage: vi.fn(),
  }),
}));

vi.mock("../../viewmodels/useWorkstationPreferencesViewModel", () => ({
  useWorkstationPreferencesViewModel: () => ({
    theme: "dark",
    setTheme: vi.fn(),
    accent: "signal-lime",
    setAccent: vi.fn(),
    availableAccents: [],
    density: "comfortable" as const,
    setDensity: vi.fn(),
    language: "en",
    setLanguage: vi.fn(),
    privacyBlur: false,
    setPrivacyBlur: vi.fn(),
    numeralSystem: "latn" as const,
    setNumeralSystem: vi.fn(),
    timezone: "UTC",
    setTimezone: vi.fn(),
    reducedMotion: false,
    setReducedMotion: vi.fn(),
    toastPosition: "top-end" as const,
    setToastPosition: vi.fn(),
    startupTarget: "default",
    setStartupTarget: vi.fn(),
    clearStartupTarget: vi.fn(),
    activeContextKey: mockState.tenantScope,
    isStartupTargetEnforcedByRole: false,
    enforcingRoleName: null,
    startupTargetFallbackActive: false,
    startupTargetFallbackReason: null,
    syncStatus: "idle" as const,
    pendingCount: 0,
    persistError: null,
    isLoadingPreferences: false,
    isPreferencesError: false,
    preferencesError: null,
    refetchPreferences: vi.fn(),
    preferences: mockState.preferences,
    patchRecordDisplayPreferences: (...args: unknown[]) =>
      mockState.patchRecordDisplayPreferences(...args),
  }),
}));

describe("AccountPreferencesView — Record display persistence, errors, reset & cache sync", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockState.isImpersonating = false;
    mockState.preferences = {
      rowVersion: "rv-1",
      recordDisplay: {
        global: { viewMode: "side_sheet", editMode: "dialog" },
        registries: { "crm.leads": { viewMode: "split_view", editMode: "inherit" } },
      },
    };
    mockState.patchRecordDisplayPreferences.mockResolvedValue({});
    mockState.repoPatchRecordDisplayPreferences.mockResolvedValue({ rowVersion: "rv-2" });
  });

  it("saves updated global preferences with rowVersion and supports granular resetGlobal", async () => {
    render(<AccountPreferencesView />);

    const viewSelect = screen.getByTestId("global-view-mode-select");
    const editSelect = screen.getByTestId("global-edit-mode-select");
    fireEvent.change(viewSelect, { target: { value: "split_view" } });
    fireEvent.change(editSelect, { target: { value: "full_page" } });

    fireEvent.click(screen.getByTestId("global-prefs-apply-btn"));

    await waitFor(() => {
      expect(mockState.patchRecordDisplayPreferences).toHaveBeenCalledWith({
        globalViewMode: "split_view",
        globalEditMode: "full_page",
        rowVersion: "rv-1",
      });
    });

    const resetBtn = screen.getByTestId("global-prefs-reset-btn");
    expect(resetBtn).toBeEnabled();
    fireEvent.click(resetBtn);

    await waitFor(() => {
      expect(mockState.patchRecordDisplayPreferences).toHaveBeenCalledWith({
        resetGlobal: true,
        rowVersion: "rv-1",
      });
    });
    expect(viewSelect).toHaveValue("adaptive");
    expect(editSelect).toHaveValue("adaptive");
  });

  it("disables Reset to adaptive when global defaults are already adaptive", () => {
    mockState.preferences = {
      rowVersion: "rv-1",
      recordDisplay: {
        global: { viewMode: "adaptive", editMode: "adaptive" },
        registries: {},
      },
    };

    render(<AccountPreferencesView />);
    expect(screen.getByTestId("global-prefs-reset-btn")).toBeDisabled();
  });

  it("surfaces conflict warning toast on HTTP 409 and preserves the user draft", async () => {
    mockState.patchRecordDisplayPreferences.mockRejectedValueOnce({ status: 409 });

    render(<AccountPreferencesView />);

    const viewSelect = screen.getByTestId("global-view-mode-select");
    fireEvent.change(viewSelect, { target: { value: "full_page" } });
    fireEvent.click(screen.getByTestId("global-prefs-apply-btn"));

    await waitFor(() => {
      expect(mockState.toastWarning).toHaveBeenCalledWith("recordExperience.conflictWarning");
    });
    expect(viewSelect).toHaveValue("full_page");
  });

  it("surfaces error toast on failed PATCH and keeps draft intact on reset failure", async () => {
    mockState.patchRecordDisplayPreferences.mockRejectedValueOnce(new Error("Network down"));

    render(<AccountPreferencesView />);

    const viewSelect = screen.getByTestId("global-view-mode-select");
    fireEvent.change(viewSelect, { target: { value: "full_page" } });
    fireEvent.click(screen.getByTestId("global-prefs-apply-btn"));

    await waitFor(() => {
      expect(mockState.toastError).toHaveBeenCalledWith("Network down");
    });
    expect(viewSelect).toHaveValue("full_page");

    mockState.patchRecordDisplayPreferences.mockRejectedValueOnce(new Error("Reset rejected"));
    fireEvent.click(screen.getByTestId("global-prefs-reset-btn"));

    await waitFor(() => {
      expect(mockState.toastError).toHaveBeenCalledWith("Reset rejected");
    });
    expect(viewSelect).toHaveValue("full_page");
  });

  it("refuses mutations and disables controls when isImpersonating is true", () => {
    mockState.isImpersonating = true;

    render(<AccountPreferencesView />);

    expect(screen.getByTestId("record-prefs-impersonation-notice")).toBeInTheDocument();
    expect(screen.getByTestId("global-view-mode-select")).toBeDisabled();
    expect(screen.getByTestId("global-edit-mode-select")).toBeDisabled();
    expect(screen.getByTestId("global-prefs-apply-btn")).toBeDisabled();
    expect(screen.getByTestId("global-prefs-reset-btn")).toBeDisabled();
    expect(mockState.patchRecordDisplayPreferences).not.toHaveBeenCalled();
  });

  it("invalidates record-display query cache on patch success and on HTTP 409 conflict", async () => {
    const qc = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });
    const invalidateSpy = vi.spyOn(qc, "invalidateQueries");
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={qc}>{children}</QueryClientProvider>
    );

    const { result } = renderHook(() => useSovereignPreferencesSlice(), { wrapper });

    await act(async () => {
      await result.current.patchRecordDisplayMutation.mutateAsync({
        globalViewMode: "split_view",
        rowVersion: "rv-1",
      });
    });

    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: ["account", "preferences", "record-display", mockState.tenantScope],
    });

    invalidateSpy.mockClear();
    mockState.repoPatchRecordDisplayPreferences.mockRejectedValueOnce({ status: 409 });

    await act(async () => {
      await expect(
        result.current.patchRecordDisplayMutation.mutateAsync({
          globalViewMode: "full_page",
          rowVersion: "rv-stale",
        }),
      ).rejects.toMatchObject({ status: 409 });
    });

    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: ["account", "preferences", "record-display", mockState.tenantScope],
    });
  });
});
