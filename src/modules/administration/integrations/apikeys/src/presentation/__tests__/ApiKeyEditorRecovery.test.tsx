import "@testing-library/jest-dom/vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiKeyDetail } from "../../domain/entities/ApiKeyDetail";
import ApiKeyDetailView from "../views/ApiKeyDetailView";

const model = vi.hoisted(() => vi.fn());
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
vi.mock("@core/routing/navigation", () => ({
  useParams: () => ({ id: "record" }),
  useRouter: () => ({}),
}));
vi.mock("@core/hooks/use-restricted-fields", () => ({ useIsFieldRestricted: () => () => false }));
vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ t: (key: string) => key, language: "en" }),
}));
vi.mock("../components/ApiKeyActivityLog", () => ({ ApiKeyActivityLog: () => null }));
vi.mock("../components/ApiKeyChartSection", () => ({ ApiKeyChartSection: () => null }));
const detail = new ApiKeyDetail({
  id: "record",
  name: "Reports",
  description: "Daily report",
  prefix: "demo",
  scopes: "reports.read,legacy.export",
  isActive: true,
  expiresAt: null,
  revokedAt: null,
  createdAt: "2026-01-01T00:00:00Z",
  rateLimitPerMinute: 60,
  burstAllowancePercent: 10,
  monthlyQuota: null,
  quotaResetDay: 1,
  alertThresholdPercent: 80,
  totalHits: 0,
  totalSuccessHits: 0,
  totalFailureHits: 0,
  lastUsedAt: null,
  lastUsedFromIp: null,
  ipWhitelist: "192.0.2.1",
  scopeChanges: [],
});
const permissions = [
  { id: "1", code: "reports.read", nameEn: "Read reports" },
  { id: "2", code: "reports.write", nameEn: "Write reports" },
];

const original = {
  recordKey: "scope-one",
  isScopeReady: true,
  detail,
  lifecycleStatus: "active",
  canUpdate: true,
  permissions,
  activityParams: { page: 1 },
  retryDetail: vi.fn(),
  update: vi.fn(),
};
function selectTab(label: string) {
  const tab = screen.getByRole("tab", { name: label });
  fireEvent.mouseDown(tab, { button: 0 });
  fireEvent.click(tab);
}
function edit() {
  const view = render(<ApiKeyDetailView />);
  fireEvent.click(screen.getByText("apikeys.scopesPanel.edit"));
  fireEvent.click(screen.getByRole("checkbox", { name: /Write reports/ }));
  selectTab("apikeys.flagship.detail.tabAccessLimits");
  fireEvent.click(screen.getByText("apikeys.settings.edit"));
  fireEvent.change(screen.getByLabelText("apikeys.settings.name"), {
    target: { value: "Unsaved title" },
  });
  return (overrides: Partial<typeof original> & { detailError?: { status: number } } = {}) => {
    model.mockReturnValue({ ...original, ...overrides });
    view.rerender(<ApiKeyDetailView />);
  };
}
describe("API key editor recovery", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    model.mockReturnValue(original);
  });

  it.each(["revoke", "delete"])(
    "closes a stale %s confirmation after rotation but keeps the editor",
    async (action) => {
      const revokeKey = vi.fn();
      const deleteKey = vi.fn();
      const allowed = { ...original, canRevoke: true, canDelete: true, revokeKey, deleteKey };
      model.mockReturnValue(allowed);
      const view = render(<ApiKeyDetailView />);
      selectTab("apikeys.flagship.detail.tabAccessLimits");
      fireEvent.click(screen.getByText("apikeys.settings.edit"));
      fireEvent.change(screen.getByLabelText("apikeys.settings.name"), {
        target: { value: "Unsaved title" },
      });
      const open = () =>
        fireEvent.click(
          screen.getAllByText(
            action === "revoke" ? "apikeys.revoke" : "apikeys.dangerZone.deleteBtn",
          )[0],
        );
      open();
      expect(await screen.findByRole("alertdialog")).toBeVisible();
      if (action === "delete")
        fireEvent.change(screen.getByRole("textbox", { name: /typeToConfirm/ }), {
          target: { value: detail.name },
        });
      model.mockReturnValue({ ...allowed, detail: detail.copyWith({ prefix: "rotated" }) });
      view.rerender(<ApiKeyDetailView />);
      expect(screen.queryByRole("alertdialog")).toBeNull();
      expect(screen.getByDisplayValue("Unsaved title")).toBeVisible();
      open();
      expect(await screen.findByRole("alertdialog")).toBeVisible();
      if (action === "delete")
        expect(screen.getByRole("textbox", { name: /typeToConfirm/ })).toHaveValue("");
      expect(revokeKey).not.toHaveBeenCalled();
      expect(deleteKey).not.toHaveBeenCalled();
    },
  );

  it("restores both edits only after a successful GET and keeps refreshed untouched values", () => {
    const show = edit();
    show({ detailError: { status: 503 } });
    expect(screen.queryByDisplayValue("Unsaved title")).toBeNull();
    expect(screen.queryByText("Reports")).toBeNull();
    expect(screen.queryByRole("checkbox")).toBeNull();
    fireEvent.click(screen.getByText("apikeys.error.retry"));
    expect(original.retryDetail).toHaveBeenCalledOnce();
    show({ detail: detail.copyWith({ description: "New from server" }) });
    expect(screen.getByRole("checkbox", { name: /Write reports/ })).toBeChecked();
    selectTab("apikeys.flagship.detail.tabAccessLimits");
    expect(screen.getByLabelText("apikeys.settings.name")).toHaveValue("Unsaved title");
    expect(screen.getByLabelText("apikeys.settings.desc")).toHaveValue("New from server");
    expect(original.update).not.toHaveBeenCalled();
  });

  it("discards only the submitted edit when the write succeeds but the read fails", async () => {
    const pending = Promise.withResolvers<boolean>();
    original.update.mockReturnValueOnce(pending.promise);
    const show = edit();
    fireEvent.submit(screen.getByLabelText("apikeys.settings.name").closest("form")!);
    expect(original.update).toHaveBeenCalledExactlyOnceWith({ name: "Unsaved title" });
    show({ detailError: { status: 503 } });
    await act(async () => {
      pending.resolve(true);
    });
    show({ detail: detail.copyWith({ name: "Unsaved title" }) });
    expect(screen.getByRole("checkbox", { name: /Write reports/ })).toBeChecked();
    selectTab("apikeys.flagship.detail.tabAccessLimits");
    expect(screen.getByText("apikeys.settings.edit")).toBeVisible();
    expect(original.update).toHaveBeenCalledOnce();
  });

  it("keeps a partially typed address editable across read recovery", () => {
    const show = edit();
    const address = () => screen.getByLabelText("apikeys.guide.addresses");
    fireEvent.change(address(), { target: { value: "198.51." } });
    show({ detailError: { status: 503 } });
    expect(screen.queryByDisplayValue("198.51.")).toBeNull();
    show();
    selectTab("apikeys.flagship.detail.tabAccessLimits");
    expect(address()).toHaveValue("198.51.");
    expect(screen.getByText("192.0.2.1")).toBeVisible();
    fireEvent.change(address(), { target: { value: "198.51.100.2" } });
    fireEvent.keyDown(address(), { key: "Enter" });
    expect(address()).toHaveValue("");
    expect(screen.getByText("198.51.100.2")).toBeVisible();
    expect(original.update).not.toHaveBeenCalled();
  });

  it("accepts current conflicting values without losing unrelated edits or submitting stale fields", () => {
    const show = edit();
    fireEvent.change(screen.getByLabelText("apikeys.settings.desc"), {
      target: { value: "Keep this edit" },
    });
    fireEvent.change(screen.getByLabelText("apikeys.guide.addresses"), {
      target: { value: "198.51." },
    });
    show({ detailError: { status: 503 } });
    show({ detail: detail.copyWith({ name: "Latest", ipWhitelist: "192.0.2.5" }) });
    selectTab("apikeys.flagship.detail.tabAccessLimits");
    fireEvent.click(screen.getByText("apikeys.settings.useLatest"));
    expect(screen.getByLabelText("apikeys.settings.name")).toHaveValue("Latest");
    expect(screen.getByLabelText("apikeys.settings.desc")).toHaveValue("Keep this edit");
    expect(screen.getByLabelText("apikeys.guide.addresses")).toHaveValue("");
    expect(screen.getByText("192.0.2.5")).toBeVisible();
    fireEvent.submit(screen.getByLabelText("apikeys.settings.name").closest("form")!);
    expect(original.update).toHaveBeenCalledExactlyOnceWith({ description: "Keep this edit" });
    selectTab("apikeys.flagship.detail.tabOverview");
    expect(screen.getByRole("checkbox", { name: /Write reports/ })).toBeChecked();
  });

  it("blocks replacement of changed grants and settings after recovery", () => {
    const show = edit();
    show({ detailError: { status: 503 } });
    show({ detail: detail.copyWith({ name: "Changed elsewhere", scopes: "reports.read" }) });
    expect(screen.getByText("apikeys.scopesPanel.grantsChanged")).toBeVisible();
    const scopesSave = screen.getByText("common.saveChanges");
    expect(scopesSave).toBeDisabled();
    fireEvent.submit(scopesSave.closest("form")!);
    selectTab("apikeys.flagship.detail.tabAccessLimits");
    expect(screen.getByText("apikeys.settings.changed")).toBeVisible();
    const settingsSave = screen.getByText("common.saveChanges");
    expect(settingsSave).toBeDisabled();
    fireEvent.submit(settingsSave.closest("form")!);
    expect(original.update).not.toHaveBeenCalled();
  });

  it.each([
    { detailError: { status: 401 } },
    { detailError: { status: 403 } },
    { detailError: { status: 404 } },
    { detailError: { status: 500 } },
    { recordKey: "scope-two" },
    { isScopeReady: false },
    { canUpdate: false },
    { lifecycleStatus: "revoked" },
  ])("discards drafts if the original context is lost (%o)", (change) => {
    const show = edit();
    show({ detailError: { status: 503 } });
    show(change);
    show();
    expect(screen.queryByDisplayValue("Unsaved title")).toBeNull();
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.getByText("apikeys.scopesPanel.edit")).toBeVisible();
    selectTab("apikeys.flagship.detail.tabAccessLimits");
    expect(screen.getByText("apikeys.settings.edit")).toBeVisible();
    expect(original.update).not.toHaveBeenCalled();
  });
});
