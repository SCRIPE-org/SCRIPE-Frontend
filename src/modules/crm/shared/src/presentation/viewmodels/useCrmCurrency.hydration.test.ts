import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CrmSettingsResponseData } from "../../types/crmSettingsSharedTypes";
import { useCrmClientPrefsStore } from "../stores/useCrmClientPrefsStore";
import { useCrmCurrency } from "./useCrmCurrency";

const mockGetSettings = vi.fn<() => Promise<CrmSettingsResponseData>>();

vi.mock("../../../../di", () => ({
  getCrmContainer: () => ({
    settingsRepository: {
      getSettings: () => mockGetSettings(),
    },
  }),
}));

vi.mock("@core/hooks/use-permission", () => ({
  usePermission: () => true,
}));

vi.mock("@core/hooks/useCurrencyRates", () => ({
  useCurrencyRates: () => ({
    fetchRates: vi.fn().mockResolvedValue(undefined),
  }),
}));

vi.mock("@core/store/useCurrencyPreference", () => ({
  useCurrencyPreference: () => ({
    exchangeRates: { USD: 1, EGP: 50, SAR: 3.75 },
    lastRatesUpdate: null,
    setRates: vi.fn(),
  }),
}));

vi.mock("@core/store/useAppStore", () => {
  const mockState = {
    isAuthenticated: true,
    user: { id: "user-1", tenantId: "tenant-scripe" },
  };
  const useAppStoreMock = Object.assign(
    (selector?: (s: typeof mockState) => unknown) => (selector ? selector(mockState) : mockState),
    { getState: () => mockState },
  );
  return { useAppStore: useAppStoreMock };
});

vi.mock("../utils/useSafeQueryClient", async () => {
  const actual = await vi.importActual<typeof import("../utils/useSafeQueryClient")>(
    "../utils/useSafeQueryClient",
  );
  return {
    ...actual,
    useCrmTenantScope: () => ({
      tenantId: "tenant-scripe",
      userId: "user-1",
      scopeKey: "tenant-scripe::user-1",
    }),
  };
});

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return React.createElement(QueryClientProvider, { client: queryClient }, children);
  };
}

describe("useCrmCurrency server settings hydration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useCrmClientPrefsStore.setState({
      defaultDealViewMode: "Table",
      boardSettings: { swimlaneMode: "none", cardDensity: "Standard", wipLimits: {} },
    });
  });

  it("hydrates Kanban default view mode, pipeline code, card density, and default lead source from server", async () => {
    mockGetSettings.mockResolvedValue({
      effectiveBaseCurrencyCode: "EGP",
      effectiveAutoConvertToBase: true,
      effectiveShowDualCurrencyBadges: true,
      effectiveDealViewMode: "Kanban",
      effectivePipelineCode: "deal.enterprise",
      effectiveCardDensity: "Compact",
      tenantSettings: {
        baseCurrencyCode: "EGP",
        defaultDealCurrencyCode: "USD",
        autoConvertAmountsToBase: true,
        showDualCurrencyBadges: true,
        allowUserCurrencyOverride: true,
        snapshotExchangeRateOnDealCreation: true,
        stageGateStrictness: "strict",
        requireVerifiedPartyOnProposal: true,
        requireCloseNotesOnWin: true,
        defaultLeadSource: "Referral",
        slaLeadResponseHours: 4,
        stalledDealThresholdDays: 14,
        duplicateDetectionMode: "strict",
        leadAutoAssignmentRule: "round_robin",
        enableCatalogPricingQuoteHandoff: true,
        enableVenueAcademyCommercialHandoff: true,
        autoCreateWorkItemsOnStageMove: true,
        defaultCommunicationChannel: "email",
        autoSyncPartyKernelOnConvert: true,
        defaultDealViewMode: "Table",
      },
      userPreferences: {
        overrideCurrencyCode: null,
        defaultDealViewMode: "Kanban",
        defaultPipelineCode: "deal.enterprise",
        cardDensity: "Compact",
        dailyDigestEnabled: true,
        stageMoveNotificationsEnabled: true,
      },
      exchangeRatesUsdBase: { USD: 1, EGP: 50 },
    });

    const { result } = renderHook(() => useCrmCurrency(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.effectivePipelineCode).toBe("deal.enterprise");
    });

    expect(mockGetSettings).toHaveBeenCalledTimes(1);
    expect(result.current.effectiveDealViewMode).toBe("Kanban");
    expect(result.current.effectiveCardDensity).toBe("Compact");
    expect(result.current.defaultLeadSource).toBe("Referral");
    expect(useCrmClientPrefsStore.getState().defaultDealViewMode).toBe("Kanban");
  });
});
