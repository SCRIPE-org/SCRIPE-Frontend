import { resolveIntlLocale } from "@core/common/utils";
import { fireEvent, render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { en } from "../../../locales/apikeys.en";
import { ar } from "../../../locales/apikeys.ar";
import { ApiKeyDetailMapper } from "../../data/mappers/ApiKeyDetailMapper";
import { ApiKeyStats } from "../../domain/entities/ApiKeyStats";
import { ApiKeyStatsCards } from "../components/ApiKeyStatsCards";
import ApiKeyDetailView from "../views/ApiKeyDetailView";

const restricted = vi.hoisted(() => new Set<string>());
const locale = vi.hoisted(() => ({ language: "en" }));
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
  useI18n: () => ({ t: (key: string) => key, language: locale.language }),
}));
vi.mock("../viewmodels/useApiKeyDetailViewModel", () => ({ useApiKeyDetailViewModel: model }));
vi.mock("../viewmodels/useApiKeyInsights", () => ({
  useApiKeyInsights: () => ({
    insights: null,
    isLoading: false,
    isFetching: false,
    isUnavailable: true,
    isDenied: false,
    error: null,
    refetch: vi.fn(),
  }),
}));
vi.mock("../viewmodels/useApiKeyUnlockedEndpoints", () => ({
  useApiKeyUnlockedEndpoints: () => ({
    data: null,
    isLoading: false,
    isUnavailable: true,
    isDenied: false,
    refetch: vi.fn(),
  }),
}));
vi.mock("../components/ApiKeyHeroBand", () => ({ ApiKeyHeroBand: () => null }));
vi.mock("../components/ApiKeySettingsPanel", () => ({ ApiKeySettingsPanel: () => null }));
vi.mock("../components/ApiKeyScopesPanel", () => ({ ApiKeyScopesPanel: () => null }));
vi.mock("../components/ApiKeyScopeHistory", () => ({ ApiKeyScopeHistory: () => null }));
vi.mock("../components/ApiKeyDangerZone", () => ({ ApiKeyDangerZone: () => null }));
vi.mock("../components/RotateKeyDialog", () => ({ RotateKeyDialog: () => null }));
vi.mock("../components/RevokeApiKeyDialog", () => ({ RevokeApiKeyDialog: () => null }));
vi.mock("../components/ApiKeyChartSection", () => ({ ApiKeyChartSection: () => "chart-panel" }));
vi.mock("../components/ApiKeyActivityLog", () => ({ ApiKeyActivityLog: () => "activity-panel" }));

const statsResponse = {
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
};
const stats = new ApiKeyStats(ApiKeyDetailMapper.toStatsEntity(statsResponse));
const unusedStats = stats.copyWith({
  totalHits: 0,
  totalSuccessHits: 0,
  totalFailureHits: 0,
  successRatePercent: 0,
  blockedHits: 0,
  currentMonthHits: 0,
  currentMinuteHits: 0,
  rateLimitUsedPercent: 0,
});
const detail = {
  isScopeReady: true,
  detail: { id: "key" },
  lifecycleStatus: "active",
  activityParams: { page: 1 },
  statsSettled: true,
  stats,
};

describe("API key metric visibility", () => {
  beforeEach(() => {
    locale.language = "en";
    restricted.clear();
    model.mockReturnValue(detail);
  });

  it("uses the Arabic locale for success and quota percentages, including bidi marks", () => {
    locale.language = "ar";
    const metrics = stats.copyWith({ monthlyQuota: 20, monthlyQuotaUsedPercent: 50 });
    const view = render(<ApiKeyStatsCards stats={metrics} isLoading={false} />);
    const percent = new Intl.NumberFormat(resolveIntlLocale("ar"), { style: "percent" });
    const quota = new Intl.NumberFormat(resolveIntlLocale("ar"), {
      style: "percent",
      minimumFractionDigits: 1,
    });
    expect(view.container.textContent).toContain(percent.format(0.9));
    expect(view.container.textContent).toContain(quota.format(0.5));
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
      stats: unusedStats,
    });
    view.rerender(<ApiKeyDetailView />);
    expect(view.getByText("apikeys.error.cachedDetails")).toBeVisible();
    expect(view.queryByText("apikeys.quickstart.title")).toBeNull();
    model.mockReturnValue(detail);
    view.rerender(<ApiKeyDetailView />);
    expect(view.queryByText("apikeys.error.cachedDetails")).toBeNull();
  });

  it("does not treat missing measurements as unlimited, zero, or a platform default", () => {
    const metrics = ApiKeyDetailMapper.toStatsEntity({
      totalHits: 10,
      lastUsedAt: null,
      lastUsedFromIp: null,
    });
    const view = render(<ApiKeyStatsCards stats={new ApiKeyStats(metrics)} isLoading={false} />);
    expect(view.container).toHaveTextContent("apikeys.stats.totalHits");
    expect(view.container).not.toHaveTextContent("apikeys.stats.unlimited");
    expect(view.container).not.toHaveTextContent("apikeys.stats.monthlyQuota");
    expect(view.container).not.toHaveTextContent("apikeys.stats.thisMinute");
    expect(view.container).not.toHaveTextContent("apikeys.stats.successRate");
    expect(view.container).not.toHaveTextContent("apikeys.stats.avgResponse");
    expect(metrics.effectiveRateLimitPerMinute).toBeNull();
    expect(metrics.blockedHits).toBeNull();
  });

  it("keeps a real zero and does not invent a percentage or a minute limit", () => {
    const metrics = ApiKeyDetailMapper.toStatsEntity({
      ...statsResponse,
      monthlyQuota: 1200,
      currentMonthHits: 0,
      monthlyQuotaUsedPercent: null,
      effectiveRateLimitPerMinute: null,
    });
    const view = render(<ApiKeyStatsCards stats={new ApiKeyStats(metrics)} isLoading={false} />);
    expect(view.getByText("0 / 1,200")).toBeVisible();
    expect(view.queryByText("0.0%")).toBeNull();
    expect(view.container).toHaveTextContent("apikeys.stats.thisMinute");
    expect(view.container).not.toHaveTextContent("apikeys.stats.rateLimit");
  });

  it.each([-1, 1.5, Number.MAX_SAFE_INTEGER + 1, NaN, Infinity])(
    "rejects malformed counts %s independently of valid fields",
    (value) => {
      const metrics = ApiKeyDetailMapper.toStatsEntity({
        ...statsResponse,
        monthlyQuota: value,
        currentMinuteHits: value,
        totalFailureHits: value,
      });
      const view = render(<ApiKeyStatsCards stats={new ApiKeyStats(metrics)} isLoading={false} />);
      for (const field of ["successRate", "monthlyQuota", "thisMinute", "rateLimit"])
        expect(view.container).not.toHaveTextContent("apikeys.stats." + field);
      expect(view.container).toHaveTextContent("apikeys.stats.avgResponse");
      expect(view.container).toHaveTextContent("apikeys.stats.totalHits");
    },
  );

  it("allows usage above the limit but rejects impossible success rates and latency", () => {
    const metrics = ApiKeyDetailMapper.toStatsEntity({
      ...statsResponse,
      monthlyQuota: 8,
      monthlyQuotaUsedPercent: 125,
      successRatePercent: 101,
      avgResponseTimeMs: -1,
    });
    const view = render(<ApiKeyStatsCards stats={new ApiKeyStats(metrics)} isLoading={false} />);
    expect(view.getByText("125.0%")).toBeVisible();
    expect(view.container).not.toHaveTextContent("apikeys.stats.successRate");
    expect(view.container).not.toHaveTextContent("apikeys.stats.avgResponse");
  });

  it.each([0, 70])(
    "does not infer unlimited access from projected null at %s percent",
    (monthlyQuotaUsedPercent) => {
      const metrics = ApiKeyDetailMapper.toStatsEntity({
        ...statsResponse,
        monthlyQuota: null,
        currentMonthHits: 35,
        monthlyQuotaUsedPercent,
      });
      const view = render(<ApiKeyStatsCards stats={new ApiKeyStats(metrics)} isLoading={false} />);
      expect(view.getByText("35")).toBeVisible();
      expect(view.getByText("apikeys.stats.monthRequests")).toBeVisible();
      expect(view.getByText("apikeys.stats.limitUnconfirmed")).toBeVisible();
      expect(view.queryByText(monthlyQuotaUsedPercent.toFixed(1) + "%")).toBeNull();
      expect(view.container).not.toHaveTextContent("apikeys.stats.unlimited");
    },
  );

  it("preserves a zero monthly limit without a percentage", () => {
    const view = render(
      <ApiKeyStatsCards
        stats={stats.copyWith({ monthlyQuota: 0, currentMonthHits: 0 })}
        isLoading={false}
      />,
    );
    expect(view.getByText("0 / 0")).toBeVisible();
    expect(view.queryByText("0.0%")).toBeNull();
    expect(view.container).not.toHaveTextContent("apikeys.stats.limitUnconfirmed");
  });

  it("distinguishes missing data from a fully restricted summary", () => {
    const metrics = new ApiKeyStats(
      ApiKeyDetailMapper.toStatsEntity({ lastUsedAt: null, lastUsedFromIp: null }),
    );
    const view = render(<ApiKeyStatsCards stats={metrics} isLoading={false} />);
    expect(view.getByRole("status")).toHaveTextContent("apikeys.error.stats");
    for (const field of ["totalHits", "monthlyQuota", "avgResponseTimeMs"])
      restricted.add("apikeys." + field);
    view.rerender(<ApiKeyStatsCards stats={stats} isLoading={false} />);
    expect(view.container).toBeEmptyDOMElement();
  });

  it("distinguishes an unconfirmed limit from a restricted quota and preserves other metrics", () => {
    const cards = () => <ApiKeyStatsCards stats={stats} isLoading={false} />;
    const view = render(cards());
    expect(view.container).toHaveTextContent("apikeys.stats.limitUnconfirmed");
    restricted.add("integrations.monthlyQuota");
    restricted.add("apikeys.blockedHits");
    restricted.add("apikeys.currentMinuteHits");
    view.rerender(cards());
    for (const key of [
      "monthlyQuota",
      "unlimited",
      "noLimit",
      "limitUnconfirmed",
      "monthRequests",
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

  it.each([en, ar])(
    "names both server variables in localized setup instructions",
    ({ apikeys }) => {
      expect(apikeys.quickstart.url).toContain("HTTPS");
      expect(apikeys.quickstart.url).toContain("GET");
      expect(apikeys.quickstart.secret).toContain("SCRIPE_API_URL");
      expect(apikeys.quickstart.secret).toContain("SCRIPE_API_KEY");
    },
  );

  it("links to the configured guide without sending the record or a referring URL", () => {
    vi.stubEnv("VITE_DOCS_URL", "https://docs.example.test/old?test=1#old");
    try {
      const view = render(<ApiKeyDetailView />);
      const accessTab = view.getByRole("tab", { name: "apikeys.flagship.detail.tabAccessLimits" });
      fireEvent.mouseDown(accessTab, { button: 0 });
      fireEvent.click(accessTab);
      fireEvent.click(view.getByRole("button", { name: /apikeys.quickstart.guide/ }));
      const link = view.getByRole("link", { name: "apikeys.quickstart.docs" });
      expect(link).toHaveAttribute(
        "href",
        "https://docs.example.test/technical/modules/integrations-overview#api-key-usage",
      );
      expect(link).toHaveAttribute("rel", "noopener noreferrer");
      expect(link).toHaveAttribute("target", "_blank");
      expect(view.getByText("apikeys.quickstart.contextEnv")).toBeVisible();
      expect(view.getByText("apikeys.quickstart.envPlaceholderNote")).toBeVisible();
      expect(view.queryByText("apikeys.quickstart.url")).toBeNull();
      expect(view.queryByText("apikeys.quickstart.secret")).toBeNull();
      expect(view.queryByText("apikeys.quickstart.run")).toBeNull();
      expect(view.queryByText("apikeys.quickstart.result")).toBeNull();
      const quickPanel = () => view.getAllByRole("tabpanel").at(-1)!;
      expect(quickPanel()).toHaveTextContent("REPLACE_WITH_YOUR_SCRIPE_API_KEY");
      const nodeTab = view.getAllByRole("tab").find((el) => /node/i.test(el.textContent ?? ""))!;
      fireEvent.mouseDown(nodeTab, { button: 0 });
      fireEvent.click(nodeTab);
      expect(quickPanel()).toHaveTextContent("process.env.SCRIPE_API_KEY");
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("copies snippet and AI prompt separately and recovers from clipboard denial", async () => {
    const writeText = vi
      .fn()
      .mockRejectedValueOnce(new Error("denied"))
      .mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    try {
      const view = render(<ApiKeyDetailView />);
      const accessTab = view.getByRole("tab", { name: "apikeys.flagship.detail.tabAccessLimits" });
      fireEvent.mouseDown(accessTab, { button: 0 });
      fireEvent.click(accessTab);
      fireEvent.click(view.getByRole("button", { name: /apikeys.quickstart.guide/ }));
      const copy = (label: string) =>
        fireEvent.click(view.getByRole("button", { name: "apikeys.quickstart." + label }));
      copy("copySnippet");
      expect(await view.findByText("apikeys.quickstart.failed")).toBeVisible();
      copy("copySnippet");
      expect(await view.findByText("apikeys.quickstart.copiedSnippet")).toBeVisible();
      expect(view.queryByText("apikeys.quickstart.failed")).toBeNull();
      expect(writeText.mock.lastCall![0]).toContain("X-API-Key");
      expect(writeText.mock.lastCall![0]).toContain("SCRIPE_API_KEY");
      copy("copyAiPrompt");
      expect(await view.findByText("apikeys.quickstart.copiedAiPrompt")).toBeVisible();
      expect(writeText.mock.lastCall![0]).toContain(
        "NEVER ask me to paste my live API key into chat",
      );
      const otherTab = view.getAllByRole("tab").find((el) => /other/i.test(el.textContent ?? ""))!;
      fireEvent.mouseDown(otherTab, { button: 0 });
      fireEvent.click(otherTab);
      expect(view.queryByRole("button", { name: "apikeys.quickstart.copySnippet" })).toBeNull();
      copy("copyAiPrompt");
      expect(writeText.mock.lastCall![0]).toContain("package.json");
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("keeps server examples accessible after usage, without replacing the chart", () => {
    const view = render(<ApiKeyDetailView />);
    expect(view.container).toHaveTextContent("chart-panel");
    const accessTab = view.getByRole("tab", { name: "apikeys.flagship.detail.tabAccessLimits" });
    fireEvent.mouseDown(accessTab, { button: 0 });
    fireEvent.click(accessTab);
    const trigger = view.getByRole("button", { name: /apikeys.quickstart.guide/ });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(trigger);
    const tabs = view.getAllByRole("tab").slice(3);
    expect(tabs).toHaveLength(11);
    for (const tab of tabs) {
      fireEvent.mouseDown(tab, { button: 0 });
      fireEvent.click(tab);
      const code = view.getAllByRole("tabpanel").at(-1)!.querySelector("pre code")!;
      expect(code).toHaveAttribute("dir", "ltr");
      expect(code.textContent).toContain("SCRIPE_API_URL");
      expect(code.textContent).toContain("SCRIPE_API_KEY");
      expect(code.textContent).toContain("X-API-Key");
      expect(code.textContent).toContain("REPLACE_WITH_YOUR_SCRIPE_API_KEY");
      expect(code.textContent).not.toMatch(/http:\/\/|console\.log\(.*API_KEY|%SCRIPE_API_KEY%/);
    }
    fireEvent.click(trigger);
    expect(view.getAllByRole("tabpanel")).toHaveLength(1);
  });

  it.each([undefined, null, -1, 0.5])(
    "does not infer first use from an invalid total (%s)",
    (totalHits) => {
      const response = { ...statsResponse, totalHits };
      model.mockReturnValue({
        ...detail,
        stats: new ApiKeyStats(ApiKeyDetailMapper.toStatsEntity(response)),
      });
      const view = render(<ApiKeyDetailView />);
      expect(view.container).toHaveTextContent("chart-panel");
      expect(view.container).not.toHaveTextContent("apikeys.quickstart.title");
      expect(view.container).not.toHaveTextContent("apikeys.stats.totalHits");
      expect(view.container).not.toHaveTextContent("apikeys.stats.successRate");
    },
  );

  it.each([
    [100, 100, 100, 100],
    [10, 9, 2, 90],
    [10, 9, 1, 100],
    [0, 9, 1, 90],
    [0, 0, 0, 100],
  ])(
    "withholds conflicting usage for total %i, success %i, failed %i and rate %i",
    (totalHits, totalSuccessHits, totalFailureHits, successRatePercent) => {
      model.mockReturnValue({
        ...detail,
        stats: unusedStats.copyWith({
          totalHits,
          totalSuccessHits,
          totalFailureHits,
          successRatePercent,
        }),
      });
      const view = render(<ApiKeyDetailView />);
      expect(view.getByText("apikeys.stats.successRateUnconfirmed")).toBeVisible();
      expect(view.queryByText("apikeys.stats.successRate")).toBeNull();
      expect(view.container).not.toHaveTextContent("apikeys.stats.successful");
      expect(view.container).not.toHaveTextContent("apikeys.stats.failed");
      expect(view.container).toHaveTextContent("apikeys.stats.avgResponse");
      expect(view.container).toHaveTextContent("chart-panel");
      const accessTab = view.getByRole("tab", { name: "apikeys.flagship.detail.tabAccessLimits" });
      fireEvent.mouseDown(accessTab, { button: 0 });
      fireEvent.click(accessTab);
      expect(view.getAllByRole("tabpanel")).toHaveLength(1);
    },
  );

  it.each([
    [3, 1, 1, 33.3],
    [16, 1, 14, 6.2],
    [16, 3, 13, 18.8],
    [10, 9, 1, 90],
  ])(
    "accepts rounded rates and unclassified responses at %i hits, %i successes, %i failures and %f percent",
    (totalHits, totalSuccessHits, totalFailureHits, successRatePercent) => {
      const metrics = stats.copyWith({
        totalHits,
        totalSuccessHits,
        totalFailureHits,
        successRatePercent,
      });
      const view = render(<ApiKeyStatsCards stats={metrics} isLoading={false} />);
      expect(view.getByText("apikeys.stats.successRate")).toBeVisible();
      expect(view.container).toHaveTextContent("apikeys.stats.blocked");
      expect(view.queryByText("apikeys.stats.successRateUnconfirmed")).toBeNull();
    },
  );

  it.each([
    ["blockedHits", "blockedHits"],
    ["currentMinuteHits", "currentMinuteHits"],
    ["currentMonthHits", "currentMonthHits"],
    ["currentMonthHits", "monthlyQuota"],
    ["currentMonthHits", "monthlyQuotaUsedPercent"],
  ])("respects visible %s and never infers it through restricted %s", (counter, field) => {
    const active = unusedStats.copyWith({ [counter]: 1 });
    model.mockReturnValue({ ...detail, stats: active });
    const view = render(<ApiKeyDetailView />);
    expect(view.getByText("chart-panel")).toBeVisible();
    const accessTab = view.getByRole("tab", { name: "apikeys.flagship.detail.tabAccessLimits" });
    fireEvent.mouseDown(accessTab, { button: 0 });
    fireEvent.click(accessTab);
    expect(view.getAllByRole("tabpanel")).toHaveLength(1);
    restricted.add("integrations." + field);
    view.rerender(<ApiKeyDetailView />);
    expect(view.getAllByRole("tabpanel")).toHaveLength(2);
    const hidden = view.container.textContent;
    model.mockReturnValue({ ...detail, stats: unusedStats });
    view.rerender(<ApiKeyDetailView />);
    expect(view.container.textContent).toBe(hidden);
  });

  it("omits a blocked count larger than failures without changing valid outcomes", () => {
    const metrics = stats.copyWith({ blockedHits: 2 });
    const view = render(<ApiKeyStatsCards stats={metrics} isLoading={false} />);
    expect(view.container).not.toHaveTextContent("apikeys.stats.blocked");
    expect(view.getByText("90%")).toBeVisible();
  });

  it.each(["apikeys", "integrations"])(
    "does not signal conflicts or first use through restricted %s fields",
    (resource) => {
      for (const field of [
        "totalHits",
        "totalSuccessHits",
        "totalFailureHits",
        "successRatePercent",
      ]) {
        restricted.clear();
        restricted.add(resource + "." + field);
        model.mockReturnValue({ ...detail, stats: unusedStats });
        const view = render(<ApiKeyDetailView />);
        expect(view.queryByText("apikeys.stats.successRate")).toBeNull();
        const accessTab = view.getByRole("tab", {
          name: "apikeys.flagship.detail.tabAccessLimits",
        });
        fireEvent.mouseDown(accessTab, { button: 0 });
        fireEvent.click(accessTab);
        expect(view.getAllByRole("tabpanel")).toHaveLength(1);
        const hidden = view.container.textContent;
        const changed = unusedStats.copyWith({ [field]: 3 });
        model.mockReturnValue({ ...detail, stats: changed });
        view.rerender(<ApiKeyDetailView />);
        expect(view.container.textContent).toBe(hidden);
        expect(view.queryByText("apikeys.stats.successRateUnconfirmed")).toBeNull();
        view.unmount();
      }
    },
  );

  it.each(["totalSuccessHits", "totalFailureHits", "successRatePercent"])(
    "does not infer first use from a projected %s",
    (field) => {
      model.mockReturnValue({ ...detail, stats: unusedStats.copyWith({ [field]: null }) });
      const view = render(<ApiKeyDetailView />);
      expect(view.getByText("chart-panel")).toBeVisible();
      const accessTab = view.getByRole("tab", { name: "apikeys.flagship.detail.tabAccessLimits" });
      fireEvent.mouseDown(accessTab, { button: 0 });
      fireEvent.click(accessTab);
      expect(view.getAllByRole("tabpanel")).toHaveLength(1);
      expect(view.queryByText("apikeys.stats.successRateUnconfirmed")).toBeNull();
    },
  );

  it("keeps cached metrics visible without opening first use during a refresh", () => {
    model.mockReturnValue({ ...detail, stats: unusedStats, statsSettled: false });
    const view = render(<ApiKeyDetailView />);
    expect(view.getByText("apikeys.stats.totalHits")).toBeVisible();
    expect(view.getByText("chart-panel")).toBeVisible();
    const accessTab = view.getByRole("tab", { name: "apikeys.flagship.detail.tabAccessLimits" });
    fireEvent.mouseDown(accessTab, { button: 0 });
    fireEvent.click(accessTab);
    expect(view.getAllByRole("tabpanel")).toHaveLength(1);
  });

  it("opens when zero usage arrives late, then respects an explicit collapse", () => {
    const unused = { ...detail, stats: unusedStats };
    model.mockReturnValue({ ...unused, isStatsLoading: true });
    const view = render(<ApiKeyDetailView />);
    const accessTab = view.getByRole("tab", { name: "apikeys.flagship.detail.tabAccessLimits" });
    fireEvent.mouseDown(accessTab, { button: 0 });
    fireEvent.click(accessTab);
    expect(view.getAllByRole("tabpanel")).toHaveLength(1);
    model.mockReturnValue(unused);
    view.rerender(<ApiKeyDetailView />);
    expect(view.getAllByRole("tabpanel")).toHaveLength(2);
    fireEvent.click(view.getByRole("button", { name: /apikeys.quickstart.guide/ }));
    model.mockReturnValue({ ...unused, isStatsLoading: true });
    view.rerender(<ApiKeyDetailView />);
    model.mockReturnValue(unused);
    view.rerender(<ApiKeyDetailView />);
    expect(view.getAllByRole("tabpanel")).toHaveLength(1);
  });

  it("opens first-use instructions for a verified unused key and hides them on stale data", () => {
    const unused = { ...detail, stats: unusedStats };
    model.mockReturnValue(unused);
    const view = render(<ApiKeyDetailView />);
    expect(view.container).not.toHaveTextContent("chart-panel");
    const accessTab = view.getByRole("tab", { name: "apikeys.flagship.detail.tabAccessLimits" });
    fireEvent.mouseDown(accessTab, { button: 0 });
    fireEvent.click(accessTab);
    expect(view.getAllByRole("tabpanel")).toHaveLength(2);
    model.mockReturnValue({ ...unused, verifyingDetail: true });
    view.rerender(<ApiKeyDetailView />);
    expect(view.getAllByRole("tabpanel")).toHaveLength(1);
    expect(view.queryByText("apikeys.quickstart.guide")).toBeNull();
  });

  it.each(["expired", "revoked", "unknown", null])(
    "hides examples for %s lifecycle",
    (lifecycleStatus) => {
      model.mockReturnValue({ ...detail, lifecycleStatus });
      const view = render(<ApiKeyDetailView />);
      const accessTab = view.getByRole("tab", { name: "apikeys.flagship.detail.tabAccessLimits" });
      fireEvent.mouseDown(accessTab, { button: 0 });
      fireEvent.click(accessTab);
      expect(view.queryByText("apikeys.quickstart.guide")).toBeNull();
    },
  );

  it("only suggests first use for an active key with a visible, successful zero count", () => {
    const unused = { ...detail, stats: unusedStats };
    model.mockReturnValue(unused);
    const view = render(<ApiKeyDetailView />);
    const accessTab = () =>
      view.getByRole("tab", { name: "apikeys.flagship.detail.tabAccessLimits" });
    const clickTab = (name: string) => {
      const tab = view.getByRole("tab", { name });
      fireEvent.mouseDown(tab, { button: 0 });
      fireEvent.click(tab);
    };
    fireEvent.mouseDown(accessTab(), { button: 0 });
    fireEvent.click(accessTab());
    expect(view.container).toHaveTextContent("apikeys.quickstart.title");
    model.mockReturnValue({ ...unused, statsFailed: true });
    view.rerender(<ApiKeyDetailView />);
    expect(view.container).not.toHaveTextContent("apikeys.quickstart.title");
    model.mockReturnValue(unused);
    restricted.add("integrations.totalHits");
    view.rerender(<ApiKeyDetailView />);
    expect(view.container).not.toHaveTextContent("apikeys.quickstart.title");
    clickTab("apikeys.flagship.detail.tabOverview");
    expect(view.container).not.toHaveTextContent("apikeys.stats.totalHits");
    expect(view.container).not.toHaveTextContent("apikeys.stats.successRate");
    expect(view.container).not.toHaveTextContent("chart-panel");
    clickTab("apikeys.flagship.detail.tabRequestLog");
    expect(view.container).toHaveTextContent("activity-panel");
  });

  it("does not display redacted chart series or paged activity as empty data", () => {
    const view = render(<ApiKeyDetailView />);
    const clickTab = (name: string) => {
      const tab = view.getByRole("tab", { name });
      fireEvent.mouseDown(tab, { button: 0 });
      fireEvent.click(tab);
    };
    expect(view.container).toHaveTextContent("chart-panel");
    clickTab("apikeys.flagship.detail.tabRequestLog");
    expect(view.container).toHaveTextContent("activity-panel");
    restricted.add("apikeys.successHits");
    restricted.add("integrations.items.ipAddress");
    view.rerender(<ApiKeyDetailView />);
    expect(view.queryByRole("tab", { name: "apikeys.flagship.detail.tabRequestLog" })).toBeNull();
    expect(view.container).not.toHaveTextContent("activity-panel");
    clickTab("apikeys.flagship.detail.tabOverview");
    expect(view.container).not.toHaveTextContent("chart-panel");
    expect(view.container).toHaveTextContent("apikeys.stats.avgResponse");
  });
});
