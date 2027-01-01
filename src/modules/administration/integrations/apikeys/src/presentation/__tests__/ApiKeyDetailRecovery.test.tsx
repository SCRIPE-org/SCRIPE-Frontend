import "@testing-library/jest-dom/vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ApiKeyDetailView from "../views/ApiKeyDetailView";

const { route, getById, getStats, getChartData, getActivity, getInsights } = vi.hoisted(() => ({
  route: { id: "first" },
  getById: vi.fn(),
  getStats: vi.fn(),
  getChartData: vi.fn(),
  getActivity: vi.fn(),
  getInsights: vi.fn(),
}));

vi.mock("@modules/integrations/di", () => ({
  integrationsContainer: {
    apiKeyDetailRepository: {
      getById,
      getStats,
      getChartData,
      getActivity,
      getInsights,
    },
  },
}));
vi.mock("@core/routing/navigation", () => ({ useParams: () => route, useRouter: () => ({}) }));
vi.mock("@core/cache", () => ({
  useModuleQueryScope: () => ({ tenantScope: "tenant", epoch: 1, isScopeReady: true }),
  isContextEpochStale: () => false,
}));
vi.mock("@core/hooks/use-restricted-fields", () => ({ useIsFieldRestricted: () => () => false }));
vi.mock("@core/hooks/use-permission", () => ({ usePermission: () => false }));
vi.mock("@core/hooks/use-permission-catalog", () => ({ usePermissionCatalog: () => ({}) }));
vi.mock("@core/hooks/use-enhanced-toast", () => ({ useEnhancedToast: () => ({}) }));
vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ t: (key: string) => key, language: "en", direction: "ltr" }),
}));
vi.mock("@core/crud", () => ({ TanStackCrudTable: () => null }));
vi.mock("../components/ApiKeyHeroBand", () => ({ ApiKeyHeroBand: () => null }));
vi.mock("../components/ApiKeySettingsPanel", () => ({ ApiKeySettingsPanel: () => null }));
vi.mock("../components/ApiKeyScopesPanel", () => ({ ApiKeyScopesPanel: () => null }));
vi.mock("../components/ApiKeyScopeHistory", () => ({ ApiKeyScopeHistory: () => null }));
vi.mock("../components/ApiKeyDangerZone", () => ({ ApiKeyDangerZone: () => null }));
vi.mock("../components/RotateKeyDialog", () => ({ RotateKeyDialog: () => null }));

function expectUsageReads(count: number) {
  for (const read of [getStats, getChartData, getActivity])
    expect(read).toHaveBeenCalledTimes(count);
}

function mount(
  client = new QueryClient({ defaultOptions: { queries: { retry: false, retryDelay: 0 } } }),
) {
  const page = () => (
    <QueryClientProvider client={client}>
      <ApiKeyDetailView />
    </QueryClientProvider>
  );
  const { rerender } = render(page());
  return () => {
    route.id = "second";
    rerender(page());
  };
}

describe("API key detail query recovery", () => {
  beforeEach(() => {
    route.id = "first";
    getById.mockReset().mockImplementation(async (id: string) => ({ id, status: "revoked" }));
    getStats.mockReset().mockResolvedValue(null);
    getChartData.mockReset().mockResolvedValue([]);
    getActivity.mockReset().mockResolvedValue({ items: [], totalCount: 0 });
    getInsights.mockReset().mockRejectedValue({ status: 404 });
  });

  it.each(["active", "revoked"])(
    "waits for readable %s detail before loading usage",
    async (status) => {
      const detail = Promise.withResolvers<{ id: string; status: string }>();
      getById.mockReturnValueOnce(detail.promise);
      mount();
      expect(getById).toHaveBeenCalledExactlyOnceWith("first");
      expectUsageReads(0);
      detail.resolve({ id: "first", status });
      await waitFor(() => expectUsageReads(1));
    },
  );

  it.each([401, 403, 404])("stops after a single detail read on %i", async (status) => {
    getById.mockRejectedValue({ status });
    mount(new QueryClient({ defaultOptions: { queries: { retry: 1, retryDelay: 0 } } }));
    await screen.findByRole("heading", {
      name: status === 404 ? "apikeys.error.notFound" : "apikeys.error.denied",
    });
    expect(getById).toHaveBeenCalledExactlyOnceWith("first");
    expectUsageReads(0);
    expect(screen.queryByText("apikeys.error.retry")).not.toBeInTheDocument();
  });

  it("keeps usage blocked through a temporary detail failure until retry succeeds", async () => {
    getById.mockRejectedValue({ status: 503 });
    mount();
    const retry = await screen.findByText("apikeys.error.retry");
    expectUsageReads(0);
    getById.mockResolvedValue({ id: "first", status: "revoked" });
    fireEvent.click(retry);
    await waitFor(() => expectUsageReads(1));
  });

  it.each([0, 60_000])(
    "hides %i ms old detail and usage while revalidation ends in denial",
    async (age) => {
      const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
      client.setQueryData(
        ["apikey-detail", "first", "tenant"],
        { id: "first", status: "active" },
        { updatedAt: Date.now() - age },
      );
      const detail = Promise.withResolvers<never>();
      getById.mockReturnValueOnce(detail.promise);
      mount(client);
      expect(getById).toHaveBeenCalledExactlyOnceWith("first");
      expectUsageReads(0);
      expect(screen.queryByText("apikeys.chart.range.24h")).not.toBeInTheDocument();
      detail.reject({ status: 403 });
      await screen.findByRole("heading", { name: "apikeys.error.denied" });
      expectUsageReads(0);
    },
  );

  it.each(["errors", "response"])(
    "retains %s over 7 days on retry and resets the next key",
    async (metric) => {
      const changeKey = mount();
      const week = await screen.findByText("apikeys.chart.range.7d");
      const selected = `apikeys.chart.view.${metric}`;
      fireEvent.click(screen.getByText(selected));
      expect(screen.getByText(selected)).toHaveAttribute("data-state", "on");
      getChartData.mockRejectedValueOnce(new Error("temporary"));
      fireEvent.click(week);
      fireEvent.click(await screen.findByText("apikeys.error.retry"));
      expect(await screen.findByText("apikeys.chart.range.7d")).toHaveAttribute("data-state", "on");
      expect(screen.getByText(selected)).toHaveAttribute("data-state", "on");
      expect(getChartData).toHaveBeenLastCalledWith(
        "first",
        expect.objectContaining({ granularity: "daily" }),
      );
      changeKey();
      expect(await screen.findByText("apikeys.chart.range.24h")).toHaveAttribute(
        "data-state",
        "on",
      );
      expect(screen.getByText("apikeys.chart.view.volume")).toHaveAttribute("data-state", "on");
      expect(getChartData).toHaveBeenLastCalledWith(
        "second",
        expect.objectContaining({ granularity: "hourly" }),
      );
    },
  );

  it("shows the applied activity filters after retry and resets the next key", async () => {
    const changeKey = mount();
    const logTab = await screen.findByRole("tab", {
      name: "apikeys.flagship.detail.tabRequestLog",
    });
    fireEvent.mouseDown(logTab, { button: 0 });
    fireEvent.click(logTab);
    const search = "apikeys.activity.searchPlaceholder";
    const status = "apikeys.activity.statusPlaceholder";
    fireEvent.change(await screen.findByLabelText(search), { target: { value: "/reports" } });
    fireEvent.change(screen.getByLabelText(status), { target: { value: "429" } });
    const method = "apikeys.activity.method";
    fireEvent.keyDown(screen.getByLabelText(method), { key: "g" });
    const apply = screen.getByText("common.filter");
    await waitFor(() => expect(apply).toBeEnabled());
    getActivity.mockRejectedValueOnce(new Error("temporary"));
    fireEvent.click(apply);
    fireEvent.click(await screen.findByText("apikeys.error.retry"));
    expect(await screen.findByLabelText(search)).toHaveValue("/reports");
    expect(screen.getByLabelText(status)).toHaveValue(429);
    expect(screen.getByLabelText(method)).toHaveTextContent("GET");
    expect(getActivity).toHaveBeenLastCalledWith(
      "first",
      expect.objectContaining({ endpoint: "/reports", method: "GET", statusCode: 429 }),
    );
    changeKey();
    const nextLogTab = await screen.findByRole("tab", {
      name: "apikeys.flagship.detail.tabRequestLog",
    });
    fireEvent.mouseDown(nextLogTab, { button: 0 });
    fireEvent.click(nextLogTab);
    expect(await screen.findByLabelText(search)).toHaveValue("");
    expect(screen.getByLabelText(status)).toHaveValue(null);
    expect(screen.getByLabelText(method)).toHaveTextContent("apikeys.activity.anyMethod");
    expect(getActivity).toHaveBeenLastCalledWith("second", { page: 1, pageSize: 50 });
  });
});
