import { render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiKeyStats } from "../../domain/entities/ApiKeyStats";
import { ApiKeyStatsCards } from "../components/ApiKeyStatsCards";
import ApiKeyDetailView from "../views/ApiKeyDetailView";

const restricted = vi.hoisted(() => new Set<string>());
const model = vi.hoisted(() => vi.fn());
vi.mock("@core/routing/navigation", () => ({
  useParams: () => ({ id: "key" }),
  useRouter: () => ({}),
}));
vi.mock("@core/hooks/use-restricted-fields", () => ({
  useIsFieldRestricted: (resource: string) => (field: string) =>
    restricted.has(resource + "." + field),
}));
vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ t: (key: string) => key, language: "en" }),
}));
vi.mock("../viewmodels/useApiKeyDetailViewModel", () => ({ useApiKeyDetailViewModel: model }));
vi.mock("../components/ApiKeyHeroBand", () => ({ ApiKeyHeroBand: () => null }));
vi.mock("../components/ApiKeySettingsPanel", () => ({ ApiKeySettingsPanel: () => null }));
vi.mock("../components/ApiKeyScopesPanel", () => ({ ApiKeyScopesPanel: () => null }));
vi.mock("../components/ApiKeyScopeHistory", () => ({ ApiKeyScopeHistory: () => null }));
vi.mock("../components/ApiKeyDangerZone", () => ({ ApiKeyDangerZone: () => null }));
vi.mock("../components/RotateKeyDialog", () => ({ RotateKeyDialog: () => null }));
vi.mock("../components/RevokeApiKeyDialog", () => ({ RevokeApiKeyDialog: () => null }));
vi.mock("../components/ApiKeyChartSection", () => ({ ApiKeyChartSection: () => "chart-panel" }));
vi.mock("../components/ApiKeyActivityLog", () => ({ ApiKeyActivityLog: () => "activity-panel" }));

const stats = new ApiKeyStats({
  totalHits: 10,
  totalSuccessHits: 9,
  totalFailureHits: 1,
  successRatePercent: 90,
  blockedHits: 1,
  avgResponseTimeMs: 42,
  lastUsedAt: null,
  lastUsedFromIp: null,
  currentMonthHits: 10,
  monthlyQuota: null,
  monthlyQuotaUsedPercent: 0,
  currentMinuteHits: 2,
  effectiveRateLimitPerMinute: 100,
  rateLimitUsedPercent: 2,
});
const detail = {
  isScopeReady: true,
  detail: { id: "key" },
  lifecycleStatus: "active",
  activityParams: { page: 1 },
  stats,
};

describe("API key metric visibility", () => {
  beforeEach(() => {
    restricted.clear();
    model.mockReturnValue(detail);
  });

  it("explains a paused metadata read before and after initial load without suggesting a retry", () => {
    model.mockReturnValue({
      ...detail,
      detailPaused: true,
      verifyingDetail: true,
      detail: undefined,
    });
    const view = render(<ApiKeyDetailView />);
    expect(view.getByText("apikeys.error.waitingForConnection")).toBeVisible();
    expect(view.queryByText("apikeys.error.retry")).toBeNull();
    model.mockReturnValue({
      ...detail,
      detailPaused: true,
      verifyingDetail: true,
      stats: stats.copyWith({ totalHits: 0 }),
    });
    view.rerender(<ApiKeyDetailView />);
    expect(view.getByText("apikeys.error.cachedDetails")).toBeVisible();
    expect(view.queryByText("apikeys.quickstart.title")).toBeNull();
    model.mockReturnValue(detail);
    view.rerender(<ApiKeyDetailView />);
    expect(view.queryByText("apikeys.error.cachedDetails")).toBeNull();
  });

  it("distinguishes an unlimited quota from a hidden quota and preserves other metrics", () => {
    const cards = () => <ApiKeyStatsCards stats={stats} isLoading={false} />;
    const view = render(cards());
    expect(view.container).toHaveTextContent("apikeys.stats.unlimited");
    restricted.add("integrations.monthlyQuota");
    restricted.add("apikeys.blockedHits");
    restricted.add("apikeys.currentMinuteHits");
    view.rerender(cards());
    for (const key of [
      "monthlyQuota",
      "unlimited",
      "noLimit",
      "blocked",
      "thisMinute",
      "rateLimit",
    ]) {
      expect(view.container).not.toHaveTextContent("apikeys.stats." + key);
    }
    expect(view.container).toHaveTextContent("apikeys.stats.avgResponse");
    expect(view.container).toHaveTextContent("apikeys.stats.successRate");
  });

  it.each(["rateLimitPerMinute", "effectiveRateLimitPerMinute"])(
    "does not reveal the rate when %s is hidden",
    (field) => {
      restricted.add("apikeys." + field);
      const view = render(<ApiKeyStatsCards stats={stats} isLoading={false} />);
      expect(view.container).not.toHaveTextContent("apikeys.stats.rateLimit");
      expect(view.container).toHaveTextContent("apikeys.stats.thisMinute");
    },
  );

  it("only suggests first use for an active key with a visible, successful zero count", () => {
    const unused = { ...detail, stats: stats.copyWith({ totalHits: 0 }) };
    model.mockReturnValue(unused);
    const view = render(<ApiKeyDetailView />);
    expect(view.container).toHaveTextContent("apikeys.quickstart.title");
    model.mockReturnValue({ ...unused, statsFailed: true });
    view.rerender(<ApiKeyDetailView />);
    expect(view.container).not.toHaveTextContent("apikeys.quickstart.title");
    model.mockReturnValue(unused);
    restricted.add("integrations.totalHits");
    view.rerender(<ApiKeyDetailView />);
    expect(view.container).not.toHaveTextContent("apikeys.quickstart.title");
    expect(view.container).not.toHaveTextContent("apikeys.stats.totalHits");
    expect(view.container).not.toHaveTextContent("apikeys.stats.successRate");
    expect(view.container).not.toHaveTextContent("chart-panel");
    expect(view.container).toHaveTextContent("activity-panel");
  });

  it("does not display redacted chart series or paged activity as empty data", () => {
    const view = render(<ApiKeyDetailView />);
    expect(view.container).toHaveTextContent("chart-panel");
    expect(view.container).toHaveTextContent("activity-panel");
    restricted.add("apikeys.successHits");
    restricted.add("integrations.items.ipAddress");
    view.rerender(<ApiKeyDetailView />);
    expect(view.container).not.toHaveTextContent("chart-panel");
    expect(view.container).not.toHaveTextContent("activity-panel");
    expect(view.container).toHaveTextContent("apikeys.stats.avgResponse");
  });
});
