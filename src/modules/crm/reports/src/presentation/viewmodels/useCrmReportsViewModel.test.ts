import { createElement, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor, act } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CrmReportEntity } from "../../domain/entities/CrmReportEntity";

const { mockGetPipelineReport, mockGetSettings } = vi.hoisted(() => ({
  mockGetPipelineReport: vi.fn(),
  mockGetSettings: vi.fn(),
}));

vi.mock("react-phone-number-input", () => ({
  default: () => null,
  isValidPhoneNumber: () => true,
}));
vi.mock("react-phone-number-input/flags", () => ({ default: {} }));
vi.mock("react-phone-number-input/locale/en.json", () => ({ default: {} }));
vi.mock("react-phone-number-input/locale/ar.json", () => ({ default: {} }));

vi.mock("@modules/crm/di", () => ({
  getCrmContainer: () => ({
    reportsRepository: {
      getPipelineReport: mockGetPipelineReport,
    },
    settingsRepository: {
      getSettings: mockGetSettings,
    },
  }),
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string) => key,
    language: "en",
  }),
}));

import { useCrmReportsViewModel } from "./useCrmReportsViewModel";

function createWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return function Wrapper({ children }: { children: ReactNode }) {
    return createElement(QueryClientProvider, { client }, children);
  };
}

describe("useCrmReportsViewModel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetSettings.mockResolvedValue({
      effectiveBaseCurrencyCode: "SAR",
      effectiveAutoConvertToBase: true,
      effectiveShowDualCurrencyBadges: true,
      tenantSettings: { baseCurrencyCode: "SAR" },
      userPreferences: {},
      exchangeRatesUsdBase: { SAR: 3.75, USD: 1 },
    });
    mockGetPipelineReport.mockResolvedValue(
      new CrmReportEntity({
        generatedAtUtc: "2026-12-01T10:00:00Z",
        pipelineId: "pipe-1",
        pipelineNameEn: "Commercial Pipeline",
        pipelineNameAr: "المسار التجاري",
        isAmountMasked: false,
        currencyBreakdowns: [
          {
            currencyCode: "SAR",
            openDealsCount: 2,
            wonDealsCount: 1,
            lostDealsCount: 0,
            totalOpenValue: 500000,
            totalWeightedForecastValue: 250000,
            totalWonValue: 200000,
            totalLostValue: 0,
            stages: [
              {
                stageKey: "default.discovery",
                labelEn: "Discovery",
                labelAr: "استكشاف",
                sortOrder: 1,
                probabilityPercent: 20,
                requiresVerifiedContact: false,
                dealCount: 2,
                totalAmount: 500000,
                weightedForecastAmount: 100000,
              },
            ],
          },
          {
            currencyCode: "USD",
            openDealsCount: 1,
            wonDealsCount: 0,
            lostDealsCount: 0,
            totalOpenValue: 100000,
            totalWeightedForecastValue: 50000,
            totalWonValue: 0,
            totalLostValue: 0,
            stages: [
              {
                stageKey: "default.discovery",
                labelEn: "Discovery",
                labelAr: "استكشاف",
                sortOrder: 1,
                probabilityPercent: 20,
                requiresVerifiedContact: false,
                dealCount: 1,
                totalAmount: 100000,
                weightedForecastAmount: 20000,
              },
            ],
          },
        ],
        leadFunnel: {
          totalLeads: 5,
          newCount: 2,
          workingCount: 1,
          qualifiedCount: 1,
          convertedCount: 1,
          disqualifiedCount: 0,
          qualificationRatePercent: 40,
          conversionRatePercent: 20,
        },
        winLoss: {
          totalClosedDeals: 1,
          wonCount: 1,
          lostCount: 0,
          winRatePercent: 100,
          avgCycleDays: 10,
        },
        activities: {
          totalActivitiesCount: 4,
          callsCount: 2,
          meetingsCount: 1,
          communicationsSentCount: 1,
          followUpsCreatedCount: 0,
        },
      }),
    );
  });

  it("exposes isolated currency buckets and converted base breakdown without legacy client CSV helpers", async () => {
    const { result } = renderHook(() => useCrmReportsViewModel(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.state.stage).toBe("success");
    });

    expect(result.current.activeCurrencyBreakdown?.currencyCode).toBe("SAR");
    expect(result.current.convertedBaseBreakdown?.openDealsCount).toBe(3);

    act(() => {
      result.current.setSelectedCurrency("USD");
    });
    expect(result.current.activeCurrencyBreakdown?.currencyCode).toBe("USD");
  });
});
