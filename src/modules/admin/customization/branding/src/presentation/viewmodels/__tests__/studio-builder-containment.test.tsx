import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import "@testing-library/jest-dom";

const { mockCustomizationRepository, mockThemeMarketplaceRepository, mockToastError } = vi.hoisted(
  () => ({
    mockCustomizationRepository: {
      getMyBranding: vi.fn(),
      getTenantSettingsById: vi.fn(),
      updateMySettings: vi.fn(),
      updateTenantSettingsById: vi.fn(),
      publishBranding: vi.fn(),
      discardDraft: vi.fn(),
      resetBranding: vi.fn(),
    },
    mockThemeMarketplaceRepository: {
      create: vi.fn(),
    },
    mockToastError: vi.fn(),
  }),
);

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ t: (key: string) => key, language: "en" }),
}));

vi.mock("@core/hooks/use-enhanced-toast", () => ({
  useEnhancedToast: () => ({ success: vi.fn(), error: mockToastError }),
}));

vi.mock("@core/crud/customFieldsExtension", () => ({
  assertSelectCustomFieldValuesValid: vi.fn(),
  CustomFieldValidationError: class extends Error {},
  useCustomFieldsFormFields: () => ({ fieldConfigs: [], isLoading: false, refetch: vi.fn() }),
  getCustomFieldsExtension: () => null,
  decodeCustomFieldName: (name: string) => name,
}));

vi.mock("@modules/customization/di", () => ({
  customizationContainer: {
    customizationRepository: mockCustomizationRepository,
    themeMarketplaceRepository: mockThemeMarketplaceRepository,
  },
}));

import { useBuilderStore } from "../useBuilderStore";
import { useStudioViewModel } from "../useStudioViewModel";
import {
  COMPONENT_CATALOG,
  DEFAULT_CANVAS_BACKGROUND,
  DEFAULT_CANVAS_GRID_ROWS,
} from "../../../domain/entities/CanvasComponent";

function createQueryWrapper(
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } }),
) {
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}

describe("Customizer Studio Builder flush and unsolicited auto-PUT containment", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    const brandingProps = {
      companyName: "SCRIPE Club",
      primaryColor: "#C6FF00",
      loginBrandingJson: JSON.stringify({ layout: "centered", headline: "Welcome" }),
      draftBrandingJson: null,
      dashboardThemeJson: null,
      slotConfigJson: null,
      settingsVersion: 3,
      isSafeMode: false,
    };
    mockCustomizationRepository.getMyBranding.mockResolvedValue({
      ...brandingProps,
      toProps: () => brandingProps,
    });
    mockCustomizationRepository.updateMySettings.mockResolvedValue(undefined);
    mockCustomizationRepository.updateTenantSettingsById.mockResolvedValue(undefined);
    useBuilderStore.getState().initialize([], DEFAULT_CANVAS_GRID_ROWS, DEFAULT_CANVAS_BACKGROUND);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("keeps hasUserEdited=false across initialize, setActivePage tab switches, zoom, and selection", () => {
    const store = useBuilderStore.getState();
    expect(store.hasUserEdited).toBe(false);

    // Tab switching between login / forgotPassword / resetPassword is read-only
    act(() => {
      useBuilderStore.getState().setActivePage("forgotPassword");
      useBuilderStore.getState().setActivePage("resetPassword");
      useBuilderStore.getState().setActivePage("login");
      useBuilderStore.getState().selectComponent(null);
      useBuilderStore.getState().setZoom(125);
      useBuilderStore.getState().setSnapToGrid(false);
    });
    expect(useBuilderStore.getState().hasUserEdited).toBe(false);

    // Actual component addition marks hasUserEdited=true and markSynced clears it cleanly
    const editableWidget =
      COMPONENT_CATALOG.find((item) => !item.singleton) ?? COMPONENT_CATALOG[0];
    expect(editableWidget).toBeDefined();
    act(() => {
      useBuilderStore.getState().addComponent(editableWidget.type);
    });
    expect(useBuilderStore.getState().hasUserEdited).toBe(true);

    act(() => {
      useBuilderStore.getState().markSynced();
    });
    expect(useBuilderStore.getState().hasUserEdited).toBe(false);

    // Switching page AFTER markSynced stays clean
    act(() => {
      useBuilderStore.getState().setActivePage("forgotPassword");
    });
    expect(useBuilderStore.getState().hasUserEdited).toBe(false);
  });

  it("never triggers unsolicited 5s background PUTs on panel/tab navigation or dirty draft state unless explicitly saved, and preserves dirty edits across refetches", async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { result } = renderHook(() => useStudioViewModel(), {
      wrapper: createQueryWrapper(queryClient),
    });

    await waitFor(() => {
      expect(mockCustomizationRepository.getMyBranding).toHaveBeenCalledTimes(1);
    });
    await waitFor(() => {
      expect(result.current.draft.companyName).toBe("SCRIPE Club");
    });
    expect(result.current.draft.primaryColor).toBe("#C6FF00");
    expect(result.current.draft.headline).toBe("Welcome");

    expect(result.current.isDirty).toBe(false);
    expect(mockCustomizationRepository.updateMySettings).not.toHaveBeenCalled();

    // Switching panels/tabs or device previews leaves isDirty=false and executes zero PUTs
    vi.useFakeTimers();
    act(() => {
      result.current.setActivePanel("builder");
      result.current.setActiveAuthPage("forgot-password");
      result.current.setDeviceSize("tablet");
      result.current.setActivePanel("layout");
      result.current.setActiveAuthPage("login");
    });
    expect(result.current.isDirty).toBe(false);

    await act(async () => {
      vi.advanceTimersByTime(10000);
    });
    expect(mockCustomizationRepository.updateMySettings).not.toHaveBeenCalled();
    expect(mockCustomizationRepository.updateTenantSettingsById).not.toHaveBeenCalled();

    // Even when draft becomes dirty via explicit edit, background 5s timer MUST NOT auto-PUT
    act(() => {
      result.current.updateDraft("primaryColor", "#112233");
    });
    expect(result.current.isDirty).toBe(true);

    await act(async () => {
      vi.advanceTimersByTime(10000);
    });
    expect(mockCustomizationRepository.updateMySettings).not.toHaveBeenCalled();

    // Background branding refetch must NOT discard dirty local edits
    vi.useRealTimers();
    const refetchedProps = {
      companyName: "Remote Co",
      primaryColor: "#999999",
      loginBrandingJson: JSON.stringify({ layout: "split", headline: "Remote" }),
      draftBrandingJson: null,
      dashboardThemeJson: null,
      slotConfigJson: null,
      settingsVersion: 4,
      isSafeMode: false,
    };
    mockCustomizationRepository.getMyBranding.mockResolvedValueOnce({
      ...refetchedProps,
      toProps: () => refetchedProps,
    });
    await act(async () => {
      await queryClient.invalidateQueries({ queryKey: ["studio-branding"] });
    });
    await waitFor(() => {
      expect(mockCustomizationRepository.getMyBranding).toHaveBeenCalledTimes(2);
    });
    expect(result.current.draft.primaryColor).toBe("#112233");
    expect(result.current.isDirty).toBe(true);

    // Explicit Save Draft triggers exactly one PUT
    await act(async () => {
      result.current.saveDraft();
    });
    await waitFor(() => {
      expect(mockCustomizationRepository.updateMySettings).toHaveBeenCalledTimes(1);
    });
  });

  it("sends draft base settingsVersion on publish after a dirty refetch, retains draft on 409 conflict, and replaces dirty draft on explicit refreshDraft", async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { result } = renderHook(() => useStudioViewModel(), {
      wrapper: createQueryWrapper(queryClient),
    });

    await waitFor(() => {
      expect(result.current.draft.companyName).toBe("SCRIPE Club");
    });

    // Edit draft locally (built on settingsVersion=3)
    act(() => {
      result.current.updateDraft("primaryColor", "#445566");
    });
    expect(result.current.isDirty).toBe(true);

    // Background refetch brings settingsVersion=4, which dirty guard preserves local draft against
    const remotePropsV4 = {
      companyName: "Remote V4",
      primaryColor: "#999999",
      loginBrandingJson: JSON.stringify({ layout: "split", headline: "Remote V4" }),
      draftBrandingJson: null,
      dashboardThemeJson: null,
      slotConfigJson: null,
      settingsVersion: 4,
      isSafeMode: false,
    };
    mockCustomizationRepository.getMyBranding.mockResolvedValueOnce({
      ...remotePropsV4,
      toProps: () => remotePropsV4,
    });
    await act(async () => {
      await queryClient.invalidateQueries({ queryKey: ["studio-branding"] });
    });
    await waitFor(() => {
      expect(mockCustomizationRepository.getMyBranding).toHaveBeenCalledTimes(2);
    });
    expect(result.current.draft.primaryColor).toBe("#445566");

    // Publish must send the draft's base version (3), not the newer background version (4)
    mockCustomizationRepository.publishBranding.mockRejectedValueOnce(
      Object.assign(new Error("Version conflict"), { status: 409 }),
    );
    await act(async () => {
      result.current.publish();
    });
    await waitFor(() => {
      expect(mockCustomizationRepository.publishBranding).toHaveBeenCalledTimes(1);
    });
    expect(mockCustomizationRepository.publishBranding).toHaveBeenCalledWith(3);
    expect(mockToastError).toHaveBeenCalledWith(
      expect.objectContaining({ title: "studio.versionConflict" }),
    );
    expect(result.current.draft.primaryColor).toBe("#445566");
    expect(result.current.isDirty).toBe(true);

    // Explicit marketplace theme apply calls refreshDraft(), which replaces the dirty draft and resets isDirty
    const appliedThemePropsV5 = {
      companyName: "Marketplace Theme Co",
      primaryColor: "#FF00AA",
      loginBrandingJson: JSON.stringify({ layout: "minimal", headline: "Applied Theme" }),
      draftBrandingJson: null,
      dashboardThemeJson: null,
      slotConfigJson: null,
      settingsVersion: 5,
      isSafeMode: false,
    };
    mockCustomizationRepository.getMyBranding.mockResolvedValueOnce({
      ...appliedThemePropsV5,
      toProps: () => appliedThemePropsV5,
    });
    await act(async () => {
      await result.current.refreshDraft();
    });
    expect(result.current.draft.companyName).toBe("Marketplace Theme Co");
    expect(result.current.draft.primaryColor).toBe("#FF00AA");
    expect(result.current.isDirty).toBe(false);

    // Subsequent publish uses the newly applied theme's base version (5)
    mockCustomizationRepository.publishBranding.mockResolvedValueOnce(undefined);
    await act(async () => {
      result.current.publish();
    });
    await waitFor(() => {
      expect(mockCustomizationRepository.publishBranding).toHaveBeenCalledTimes(2);
    });
    expect(mockCustomizationRepository.publishBranding).toHaveBeenLastCalledWith(5);
  });

  it("reports explicit refreshDraft failures, preserves local draft and preview state, and allows retry", async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { result } = renderHook(() => useStudioViewModel(), {
      wrapper: createQueryWrapper(queryClient),
    });

    await waitFor(() => {
      expect(result.current.draft.companyName).toBe("SCRIPE Club");
    });

    // Enter dirty draft + preview mode first
    act(() => {
      result.current.updateDraft("primaryColor", "#223344");
      result.current.previewTheme(JSON.stringify({ colors: { primary: "#778899" } }));
    });
    expect(result.current.isDirty).toBe(true);
    expect(result.current.isPreviewingTheme).toBe(true);

    // Failed explicit refresh (GET returns null / rejects) must preserve state and report error
    mockCustomizationRepository.getMyBranding.mockRejectedValueOnce(new Error("Network error"));
    let ok = true;
    await act(async () => {
      ok = await result.current.refreshDraft();
    });
    expect(ok).toBe(false);
    expect(result.current.draftRefreshError).toBe("studio.refreshFailed");
    expect(mockToastError).toHaveBeenCalledWith(
      expect.objectContaining({ title: "studio.refreshFailed" }),
    );
    expect(result.current.isPreviewingTheme).toBe(true);
    expect(result.current.isDirty).toBe(true);

    // Retrying explicit refresh once branding GET succeeds replaces draft and clears preview + error
    const appliedV6 = {
      companyName: "Recovered Theme Co",
      primaryColor: "#00BB99",
      loginBrandingJson: JSON.stringify({ layout: "centered", headline: "Recovered" }),
      draftBrandingJson: null,
      dashboardThemeJson: null,
      slotConfigJson: null,
      settingsVersion: 6,
      isSafeMode: false,
    };
    mockCustomizationRepository.getMyBranding.mockResolvedValueOnce({
      ...appliedV6,
      toProps: () => appliedV6,
    });
    await act(async () => {
      ok = await result.current.refreshDraft();
    });
    expect(ok).toBe(true);
    expect(result.current.draftRefreshError).toBeNull();
    expect(result.current.isPreviewingTheme).toBe(false);
    expect(result.current.isDirty).toBe(false);
    expect(result.current.draft.primaryColor).toBe("#00BB99");
  });

  it("initializes draft and draftBaseVersion from cached branding on mount so a later dirty refetch cannot silently overwrite newer branding", async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const cachedPropsV3 = {
      companyName: "Cached Club",
      primaryColor: "#123456",
      loginBrandingJson: JSON.stringify({ layout: "centered", headline: "Cached Welcome" }),
      draftBrandingJson: null,
      dashboardThemeJson: null,
      slotConfigJson: null,
      settingsVersion: 3,
      isSafeMode: false,
    };
    // Seed the query cache BEFORE mounting useStudioViewModel
    queryClient.setQueryData(["studio-branding", "self"], cachedPropsV3);

    const { result } = renderHook(() => useStudioViewModel(), {
      wrapper: createQueryWrapper(queryClient),
    });

    // Draft MUST hydrate immediately from cached branding instead of staying at DEFAULT_DRAFT
    await waitFor(() => {
      expect(result.current.draft.companyName).toBe("Cached Club");
      expect(result.current.draft.primaryColor).toBe("#123456");
    });

    // Edit draft locally while cached v3 is active
    act(() => {
      result.current.updateDraft("primaryColor", "#ABCDEF");
    });
    expect(result.current.isDirty).toBe(true);

    // Background refetch delivers v4 while draft is dirty
    const remotePropsV4 = {
      ...cachedPropsV3,
      companyName: "Remote V4 Club",
      primaryColor: "#999999",
      settingsVersion: 4,
    };
    mockCustomizationRepository.getMyBranding.mockResolvedValueOnce({
      ...remotePropsV4,
      toProps: () => remotePropsV4,
    });
    await act(async () => {
      await queryClient.invalidateQueries({ queryKey: ["studio-branding"] });
    });
    await waitFor(() => {
      expect(mockCustomizationRepository.getMyBranding).toHaveBeenCalled();
    });

    // Publish MUST send pinned cached base version 3 (not newer background version 4)
    mockCustomizationRepository.publishBranding.mockResolvedValueOnce(undefined);
    await act(async () => {
      result.current.publish();
    });
    await waitFor(() => {
      expect(mockCustomizationRepository.publishBranding).toHaveBeenCalledWith(3);
    });
  });
});
