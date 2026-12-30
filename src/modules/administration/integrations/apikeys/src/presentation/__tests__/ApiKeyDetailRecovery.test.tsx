import "@testing-library/jest-dom/vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ApiKeyDetailView from "../views/ApiKeyDetailView";

const { route, getChartData, getActivity } = vi.hoisted(() => ({
  route: { id: "first" },
  getChartData: vi.fn(),
  getActivity: vi.fn(),
}));

vi.mock("@modules/integrations/di", () => ({
  integrationsContainer: {
    apiKeyDetailRepository: {
      getById: async (id: string) => ({ id, status: "revoked" }),
      getStats: async () => null,
      getChartData,
      getActivity,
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

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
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
    getChartData.mockReset().mockResolvedValue([]);
    getActivity.mockReset().mockResolvedValue({ items: [], totalCount: 0 });
  });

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
    expect(await screen.findByLabelText(search)).toHaveValue("");
    expect(screen.getByLabelText(status)).toHaveValue(null);
    expect(screen.getByLabelText(method)).toHaveTextContent("apikeys.activity.anyMethod");
    expect(getActivity).toHaveBeenLastCalledWith("second", { page: 1, pageSize: 50 });
  });
});
