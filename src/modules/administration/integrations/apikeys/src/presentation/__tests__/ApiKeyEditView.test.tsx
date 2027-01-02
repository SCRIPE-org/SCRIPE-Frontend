import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiKeyDetail } from "../../domain/entities/ApiKeyDetail";
import ApiKeyEditView from "../views/ApiKeyEditView";

const { params, push, update, revokeKey, restrictedSet, editModel } = vi.hoisted(() => ({
  params: vi.fn(),
  push: vi.fn(),
  update: vi.fn(),
  revokeKey: vi.fn(),
  restrictedSet: new Set<string>(),
  editModel: vi.fn(),
}));

vi.mock("@core/routing/navigation", () => ({ useParams: params, useRouter: () => ({ push }) }));
vi.mock("@core/hooks/use-breadcrumb-override", () => ({ useBreadcrumbOverride: vi.fn() }));
vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ t: (key: string) => key, language: "en", direction: "ltr" }),
}));
vi.mock("../viewmodels/useApiKeyRestrictedFields", () => ({
  useIsApiKeyFieldRestricted: () => (field: string) => restrictedSet.has(field),
}));
vi.mock("../viewmodels/useApiKeyOwnerOptions", () => ({
  useApiKeyOwnerOptions: () => ({ options: [], isLoading: false, isUnavailable: true }),
}));
vi.mock("../viewmodels/useApiKeyEditViewModel", () => ({ useApiKeyEditViewModel: editModel }));
vi.mock("@core/ui/chart", () => ({ ScripeBarChart: () => <div data-testid="bar-chart" /> }));

const sampleDetail = new ApiKeyDetail({
  id: "enc-key-1",
  name: "Partner Access",
  description: "Partner sync",
  prefix: "7f9ab91f",
  scopes: "reports.view,exports.read",
  environment: "Production",
  useCase: "connector",
  iconKey: "plug",
  iconColor: "violet",
  isActive: true,
  revokedAt: null,
  expiresAt: "2027-06-01T00:00:00Z",
  createdAt: "2026-10-01T00:00:00Z",
  lastUsedAt: "2026-12-30T12:00:00Z",
  lastUsedFromIp: null,
  rateLimitPerMinute: 300,
  monthlyQuota: 100000,
  alertThresholdPercent: 80,
  ipWhitelist: "203.0.113.10",
  allowedOrigins: "https://app.example.com",
  ownerUserId: null,
  notifyOnExpiry: true,
  notifyOnUnusualActivity: false,
});

function buildVm(overrides?: Record<string, unknown>) {
  return {
    detailVm: {
      isScopeReady: true,
      isDetailLoading: false,
      detailError: null,
      canUpdate: true,
      canRevoke: true,
      isBusy: false,
      lifecycleStatus: "active",
      savingEditor: null,
      writeNotice: null,
      retryDetail: vi.fn(),
      update,
      revokeKey,
    },
    insightsVm: {
      insights: {
        totalRequests: 24891,
        deltaPct: 18.4,
        dailyVolume: [
          { date: "2026-12-29", requests: 4200, success: 4200, errors: 0, avgLatencyMs: 90 },
        ],
        creator: { userId: "enc-u1", displayName: "Admin User", initials: "AU" },
      },
      isLoading: false,
      isUnavailable: false,
      isDenied: false,
    },
    detail: sampleDetail,
    environment: "Production" as const,
    draft: {
      name: sampleDetail.name,
      description: sampleDetail.description ?? "",
      useCase: sampleDetail.useCase ?? null,
      iconKey: sampleDetail.iconKey ?? null,
      iconColor: sampleDetail.iconColor ?? null,
      scopes: [...sampleDetail.scopesList],
      rateLimitPerMinute: "300",
      monthlyQuota: "100000",
      alertThresholdPercent: "80",
      ipWhitelist: "203.0.113.10",
      allowedOrigins: "https://app.example.com",
      ownerUserId: null,
      notifyOnExpiry: true,
      notifyOnUnusualActivity: false,
      expirationMode: "never" as const,
      expiresAtDate: "",
    },
    isDirty: false,
    updateField: vi.fn(),
    selectUseCase: vi.fn(),
    rateLimitProfileId: "standard" as const,
    applyRateLimitProfile: vi.fn(),
    canClearRateLimit: false,
    ownerOptions: [],
    posturePreview: null,
    validation: {
      nameError: null,
      ipIssue: null,
      originErrors: [],
      rateLimitInvalid: false,
      monthlyQuotaInvalid: false,
      alertThresholdInvalid: false,
      expirationDateError: null,
      hasValidationErrors: false,
    },
    save: vi.fn().mockResolvedValue(true),
    reset: vi.fn(),
    ...overrides,
  };
}

describe("API key dedicated edit screen", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    restrictedSet.clear();
    params.mockReturnValue({ id: "enc-key-1" });
    editModel.mockReturnValue(buildVm());
  });

  it("renders secret-unavailable banner, immutable environment notice, and disabled Save when clean", () => {
    render(<ApiKeyEditView />);
    expect(screen.getByText("apikeys.flagship.edit.secretUnavailableTitle")).toBeVisible();
    expect(screen.getByText("apikeys.flagship.environments.immutableNote")).toBeVisible();
    expect(screen.getByRole("button", { name: "apikeys.copyPrefix" })).toBeVisible();
    expect(
      screen.getByRole("button", { name: "apikeys.flagship.edit.saveChanges" }),
    ).toBeDisabled();
    expect(screen.getByTestId("bar-chart")).toBeVisible();
  });

  it("hides the public prefix and copy button when prefix is FLS-restricted", () => {
    restrictedSet.add("prefix");
    render(<ApiKeyEditView />);
    expect(screen.queryByRole("button", { name: "apikeys.copyPrefix" })).toBeNull();
    expect(screen.queryByText(/sc_live_7f9ab91f/)).toBeNull();
  });

  it("enables Save when dirty and redirects back to Detail after successful save", async () => {
    const save = vi.fn().mockResolvedValue(true);
    editModel.mockReturnValue(buildVm({ isDirty: true, save }));
    render(<ApiKeyEditView />);
    expect(screen.getByText("apikeys.flagship.edit.unsavedChanges")).toBeVisible();
    const saveBtn = screen.getByRole("button", { name: "apikeys.flagship.edit.saveChanges" });
    expect(saveBtn).toBeEnabled();
    fireEvent.click(saveBtn);
    await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    expect(push).toHaveBeenCalledWith("/integrations/apikeys/enc-key-1");
  });

  it("rejects malformed route IDs and blocks viewers lacking update permission", () => {
    params.mockReturnValue({ id: "bad/id" });
    const { rerender } = render(<ApiKeyEditView />);
    expect(screen.getByRole("heading", { name: "apikeys.error.notFound" })).toBeVisible();

    params.mockReturnValue({ id: "enc-key-1" });
    const vm = buildVm();
    vm.detailVm.canUpdate = false;
    editModel.mockReturnValue(vm);
    rerender(<ApiKeyEditView />);
    expect(screen.getByRole("heading", { name: "apikeys.error.denied" })).toBeVisible();
  });

  it("collapses the inactive network mode into a preserved-entries chip and renders Rate limit in Key summary", () => {
    render(<ApiKeyEditView />);
    expect(screen.getByText("apikeys.flagship.edit.preservedIpChip")).toBeVisible();
    expect(document.getElementById("edit-allowedOrigins")).toBeVisible();
    expect(document.getElementById("edit-ipWhitelist")).toBeNull();
    expect(screen.getByText("apikeys.flagship.edit.perMinuteShort")).toBeVisible();

    fireEvent.click(screen.getByRole("button", { name: "apikeys.flagship.edit.preservedIpChip" }));
    expect(document.getElementById("edit-ipWhitelist")).toBeVisible();
    expect(document.getElementById("edit-allowedOrigins")).toBeNull();
    expect(screen.getByText("apikeys.flagship.edit.preservedOriginsChip")).toBeVisible();
  });
});
