import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useNavigationStore } from "@core/navigation/store/useNavigationStore";
import { en as coreEn } from "@core/locales/en";
import { ar as coreAr } from "@core/locales/ar";
import { I18nProvider } from "@core/providers/i18n-provider";
import { ar, en } from "../../../locales";
import ApiKeyDetailView from "../views/ApiKeyDetailView";

const { params, push, model } = vi.hoisted(() => ({
  params: vi.fn(),
  push: vi.fn(),
  model: vi.fn(),
}));

vi.mock("@core/routing/navigation", () => ({ useParams: params, useRouter: () => ({ push }) }));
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
vi.mock("../viewmodels/useApiKeyRestrictedFields", () => ({
  useIsApiKeyFieldRestricted: () => () => false,
}));
vi.mock("../components/ApiKeyHeroBand", () => ({
  ApiKeyHeroBand: ({ detail }: { detail: { name: string } }) => <h1>{detail.name}</h1>,
}));
vi.mock("../components/ApiKeySettingsPanel", () => ({ ApiKeySettingsPanel: () => null }));
vi.mock("../components/ApiKeyScopesPanel", () => ({ ApiKeyScopesPanel: () => null }));
vi.mock("../components/ApiKeyScopeHistory", () => ({ ApiKeyScopeHistory: () => null }));
vi.mock("../components/ApiKeyDangerZone", () => ({ ApiKeyDangerZone: () => null }));
vi.mock("../components/RotateKeyDialog", () => ({ RotateKeyDialog: () => null }));
vi.mock("../components/RevokeApiKeyDialog", () => ({ RevokeApiKeyDialog: () => null }));
vi.mock("../components/ApiKeyChartSection", () => ({ ApiKeyChartSection: () => null }));
vi.mock("../components/ApiKeyActivityLog", () => ({ ApiKeyActivityLog: () => null }));

const malformed: unknown[] = [
  undefined,
  {},
  { id: "" },
  { id: 42 },
  { id: null },
  { id: "abc=" },
  { id: " " },
  { id: [] },
  { id: ["single"] },
  { id: ["first", "second"] },
  { id: ".." },
  { id: "a/b" },
  { id: "a\\b" },
  { id: "a%2Fb" },
  { id: "a?b" },
  { id: "a#b" },
  { id: " a" },
  { id: "a\n" },
];

describe.each(["en", "ar"] as const)("API key detail navigation in %s", (language) => {
  const copy = { en, ar }[language].apikeys;
  function page() {
    return (
      <I18nProvider isolatedPreview initialLanguage={language} locales={[{ ar, en }]}>
        <ApiKeyDetailView />
      </I18nProvider>
    );
  }

  beforeEach(() => {
    vi.clearAllMocks();
    model.mockImplementation((id: string) => ({
      recordKey: id,
      isScopeReady: true,
      lifecycleStatus: "revoked",
      detail: { id, name: id === "A_9-b" ? "First record" : "Second record" },
      activityParams: { page: 1 },
    }));
  });

  it("uses the translated detail breadcrumb for an untrusted segment and clears it on exit", () => {
    params.mockReturnValue({ id: "left/right" });
    const view = render(page());
    expect(useNavigationStore.getState().breadcrumbOverride).toBe(copy.detailTitle);
    view.unmount();
    expect(useNavigationStore.getState().breadcrumbOverride).toBeNull();
  });

  it.each([false, true])("announces the pending detail once while scope ready is %s", (ready) => {
    params.mockReturnValue({ id: "record" });
    model.mockReturnValue({ isScopeReady: ready, isDetailLoading: ready });
    const view = render(page());
    expect(screen.getByRole("status")).toHaveTextContent(
      { en: coreEn, ar: coreAr }[language].common.loading,
    );
    model.mockReturnValue({ isScopeReady: true, detailError: { status: 404 } });
    view.rerender(page());
    expect(screen.queryByRole("status")).toBeNull();
  });

  it.each(malformed)("rejects parameter case %# before mounting the model", (route) => {
    params.mockReturnValue(route);
    render(page());
    expect(model).not.toHaveBeenCalled();
    expect(screen.getByRole("heading", { name: copy.error.notFound })).toBeVisible();
    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(screen.queryByRole("link")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: copy.backToList }));
    expect(push).toHaveBeenCalledExactlyOnceWith("/integrations/apikeys");
  });

  it("leaves well-formed stale links to the server and does not offer a retry for 404", () => {
    params.mockReturnValue({ id: "stale_1" });
    model.mockReturnValue({ isScopeReady: true, detailError: { status: 404 } });
    render(page());
    expect(model).toHaveBeenCalledWith("stale_1");
    expect(screen.getByRole("heading", { name: copy.error.notFound })).toBeVisible();
    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(screen.getByRole("button", { name: copy.backToList })).toBeVisible();
  });

  it("passes opaque IDs unchanged and removes the prior record across an invalid link", () => {
    params.mockReturnValue({ id: "A_9-b" });
    const view = render(page());
    expect(model).toHaveBeenLastCalledWith("A_9-b");
    expect(screen.getByRole("heading", { name: "First record" })).toBeVisible();

    model.mockClear();
    params.mockReturnValue({ id: ["A_9-b"] });
    view.rerender(page());
    expect(model).not.toHaveBeenCalled();
    expect(screen.queryByText("First record")).toBeNull();
    expect(screen.getByRole("heading", { name: copy.error.notFound })).toBeVisible();

    params.mockReturnValue({ id: "Z" });
    view.rerender(page());
    expect(model).toHaveBeenLastCalledWith("Z");
    expect(screen.getByRole("heading", { name: "Second record" })).toBeVisible();
    expect(screen.queryByText("First record")).toBeNull();
    expect(screen.queryByText(copy.error.notFound)).toBeNull();
  });
});
