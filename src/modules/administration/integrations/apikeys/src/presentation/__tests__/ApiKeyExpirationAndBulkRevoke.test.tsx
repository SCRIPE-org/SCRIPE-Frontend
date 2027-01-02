import React from "react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, renderHook, act, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { ApiKeyDetail } from "../../domain/entities/ApiKeyDetail";
import { groupScopes } from "../viewmodels/apiKeyScopeSearch";
import type { ScopeOption } from "../viewmodels/apiKeyScopeSearch";
import { DataGridToolbar } from "@core/crud/table/DataGridToolbar";
import type { DataGridBulkAction } from "@core/crud/table/types";

const restrictedSet = new Set<string>();
const updateMock = vi.fn().mockResolvedValue(true);

const baseDetail = new ApiKeyDetail({
  id: "enc-key-1",
  name: "Checkout API",
  description: "Payments key",
  prefix: "sc_live_demo",
  scopes: "reports.read",
  isActive: true,
  revokedAt: null,
  expiresAt: "2027-06-30T23:59:59.000Z",
  createdAt: "2026-11-30T10:00:00.000Z",
  lastUsedAt: "2026-12-30T10:00:00.000Z",
  lastUsedFromIp: null,
  environment: "Production",
  useCase: "system_integration",
  rateLimitPerMinute: 300,
  monthlyQuota: 100000,
  alertThresholdPercent: 80,
  ipWhitelist: null,
  allowedOrigins: null,
  ownerUserId: null,
  notifyOnExpiry: true,
  notifyOnUnusualActivity: false,
});

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string, params?: Record<string, unknown>) =>
      params?.defaultValue ? String(params.defaultValue) : key,
    language: "en",
    direction: "ltr" as const,
  }),
}));

vi.mock("../viewmodels/useApiKeyRestrictedFields", () => ({
  useIsApiKeyFieldRestricted: () => (field: string) => restrictedSet.has(field),
}));

vi.mock("../viewmodels/useApiKeyDetailViewModel", () => ({
  useApiKeyDetailViewModel: () => ({
    detail: baseDetail,
    isScopeReady: true,
    isDetailLoading: false,
    detailError: null,
    lifecycleStatus: "active",
    canUpdate: true,
    canRevoke: true,
    isBusy: false,
    savingEditor: null,
    writeNotice: null,
    update: updateMock,
  }),
}));

vi.mock("../viewmodels/useApiKeyInsights", () => ({
  useApiKeyInsights: () => ({
    insights: null,
    isLoading: false,
    isUnavailable: false,
    isDenied: false,
  }),
}));

import { useApiKeyEditViewModel } from "../viewmodels/useApiKeyEditViewModel";

describe("API key expiration policy, bulk revoke modal count, and AR scope groups", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    restrictedSet.clear();
  });

  it("emits clearExpiration: true when switching an expiring key to Never expire", async () => {
    const { result } = renderHook(() => useApiKeyEditViewModel("enc-key-1"));
    act(() => {
      result.current.updateField("expirationMode", "never");
      result.current.updateField("expiresAtDate", "");
    });
    expect(result.current.isDirty).toBe(true);
    await act(async () => {
      await result.current.save();
    });
    expect(updateMock).toHaveBeenCalledWith({ clearExpiration: true });
  });

  it("emits UTC ISO expiresAt when updating to a future date and never sends clearExpiration", async () => {
    const { result } = renderHook(() => useApiKeyEditViewModel("enc-key-1"));
    act(() => {
      result.current.updateField("expiresAtDate", "2028-03-15");
    });
    await act(async () => {
      await result.current.save();
    });
    expect(updateMock).toHaveBeenCalledWith({ expiresAt: "2028-03-15T23:59:59.000Z" });
  });

  it("does not throw RangeError on unparseable expiresAtDate and blocks saving past dates", async () => {
    const { result } = renderHook(() => useApiKeyEditViewModel("enc-key-1"));
    expect(() => {
      act(() => {
        result.current.updateField("expiresAtDate", "not-a-date");
      });
    }).not.toThrow();
    expect(result.current.validation.expirationDateError).toBe(
      "apikeys.flagship.edit.expirationDatePast",
    );
    let ok = true;
    await act(async () => {
      ok = await result.current.save();
    });
    expect(ok).toBe(false);
    expect(updateMock).not.toHaveBeenCalled();

    act(() => {
      result.current.updateField("expiresAtDate", "2020-01-01");
    });
    await act(async () => {
      ok = await result.current.save();
    });
    expect(ok).toBe(false);
    expect(updateMock).not.toHaveBeenCalled();
  });

  it("blocks emitting clearExpiration when expiresAt is FLS-restricted", async () => {
    restrictedSet.add("expiresAt");
    const { result } = renderHook(() => useApiKeyEditViewModel("enc-key-1"));
    act(() => {
      result.current.updateField("expirationMode", "never");
    });
    let ok = true;
    await act(async () => {
      ok = await result.current.save();
    });
    expect(ok).toBe(false);
    expect(updateMock).not.toHaveBeenCalled();
  });

  it("substitutes {count} and {{count}} in DataGridToolbar bulk action confirmation descriptions", () => {
    const bulkActions: DataGridBulkAction[] = [
      {
        label: "Revoke selected",
        variant: "destructive",
        confirmTitle: "Confirm revoke",
        confirmDescription: "Revoke {{count}} active API keys immediately.",
        onClick: vi.fn().mockResolvedValue(undefined),
      },
    ];
    render(
      <DataGridToolbar
        showSearchBar={false}
        searchTerm=""
        searchPlaceholder=""
        onSearchChange={vi.fn()}
        orderedColumns={[]}
        effectiveVisibility={{}}
        sortableColumns={[]}
        groupableColumns={[]}
        groupBy={null}
        showSortButton={false}
        showColumnToggle={false}
        onToggleColumnVisibility={vi.fn()}
        onReorderColumns={vi.fn()}
        onResetColumns={vi.fn()}
        density="default"
        onDensityChange={vi.fn()}
        selectedIds={["a", "b"]}
        bulkActions={bulkActions}
        onClearSelection={vi.fn()}
        enableDensityToggle={false}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /Revoke selected/ }));
    expect(screen.getByText("Revoke 2 active API keys immediately.")).toBeVisible();
  });

  it("translates Members scope group header via apikeys.flagship.scopeGroups before raw fallback", () => {
    const catalog = new Map<string, ScopeOption>([
      ["members.read", { value: "members.read", label: "Read members", groupLabel: "Members" }],
    ]);
    const t = (key: string) => (key === "apikeys.flagship.scopeGroups.members" ? "الأعضاء" : key);
    const { groups } = groupScopes(catalog, [], new Set(), "", false, "Other", "Unavailable", t);
    expect([...groups.values()][0]?.title).toBe("الأعضاء");
  });
});
