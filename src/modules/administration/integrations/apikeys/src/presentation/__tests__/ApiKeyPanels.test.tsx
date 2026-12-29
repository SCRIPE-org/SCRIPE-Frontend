import { fireEvent, render, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiKeyDetail } from "../../domain/entities/ApiKeyDetail";
import { ApiKeySettingsPanel } from "../components/ApiKeySettingsPanel";
import { ApiKeyScopesPanel } from "../components/ApiKeyScopesPanel";

const restricted = vi.hoisted(() => new Set<string>());
vi.mock("@core/hooks/use-restricted-fields", () => ({
  useIsFieldRestricted: (resource: string) => (field: string) =>
    resource === "integrations" && restricted.has(field),
}));
vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ t: (key: string) => key, language: "en" }),
}));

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

describe("API key settings and scopes", () => {
  beforeEach(() => restricted.clear());

  it("keeps rejected changes and submits only edited, visible values, including zero", async () => {
    restricted.add("description");
    const save = vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    const view = render(
      <ApiKeySettingsPanel detail={detail} canUpdate isUpdating={false} onUpdate={save} />,
    );
    expect(view.queryByText(detail.description)).toBeNull();
    fireEvent.click(view.getByText("apikeys.settings.edit"));
    expect(view.queryByLabelText("apikeys.settings.desc")).toBeNull();
    const quota = view.getByLabelText("apikeys.settings.quota");
    fireEvent.change(quota, { target: { value: "0" } });
    fireEvent.click(view.getByText("common.saveChanges"));
    await waitFor(() => expect(save).toHaveBeenCalledWith({ monthlyQuota: 0 }));
    expect(view.getByDisplayValue("0")).toBe(quota);
    fireEvent.click(view.getByText("common.saveChanges"));
    await waitFor(() => expect(view.queryByLabelText("apikeys.settings.quota")).toBeNull());
  });

  it("prevents fractional limits and unsupported clear operations, and cancels edits", () => {
    const save = vi.fn();
    const view = render(
      <ApiKeySettingsPanel detail={detail} canUpdate isUpdating={false} onUpdate={save} />,
    );
    fireEvent.click(view.getByText("apikeys.settings.edit"));
    const rate = view.getByLabelText("apikeys.settings.rateLimit");
    for (const value of ["1.5", ""]) {
      fireEvent.change(rate, { target: { value } });
      fireEvent.submit(rate.closest("form")!);
    }
    fireEvent.change(rate, { target: { value: "60" } });
    fireEvent.change(view.getByLabelText("apikeys.settings.whitelist"), { target: { value: "" } });
    fireEvent.submit(rate.closest("form")!);
    expect(save).not.toHaveBeenCalled();
    fireEvent.click(view.getByText("common.cancel"));
    expect(view.getByText("192.0.2.1")).toBeTruthy();
  });

  it("edits only the visible matches while retaining hidden and unlisted scopes", async () => {
    const save = vi.fn().mockResolvedValue(true);
    const view = render(
      <ApiKeyScopesPanel
        detail={detail}
        permissions={permissions}
        canUpdate
        isUpdating={false}
        onUpdateScopes={save}
      />,
    );
    expect(view.queryByText("reports.write")).toBeNull();
    expect(view.getByText("legacy.export")).toBeTruthy();
    fireEvent.click(view.getByText("apikeys.scopesPanel.edit"));
    fireEvent.change(view.getByPlaceholderText("apikeys.scopesPanel.searchPlaceholder"), {
      target: { value: "write" },
    });
    fireEvent.click(view.getByText("apikeys.scopesPanel.selectVisible"));
    fireEvent.click(view.getByText("common.saveChanges"));
    await waitFor(() =>
      expect(save).toHaveBeenCalledWith("reports.read,legacy.export,reports.write"),
    );
    await waitFor(() => expect(view.queryByRole("checkbox")).toBeNull());
  });

  it("removes all mixed-case variants of a visible scope and preserves hidden and unlisted grants", async () => {
    const save = vi.fn().mockResolvedValue(true);
    const view = render(
      <ApiKeyScopesPanel
        detail={detail.copyWith({
          scopes: "Reports.Read,REPORTS.read,Reports.Write,Legacy.Export",
        })}
        permissions={permissions}
        canUpdate
        isUpdating={false}
        onUpdateScopes={save}
      />,
    );
    fireEvent.click(view.getByText("apikeys.scopesPanel.edit"));
    expect(view.getByRole("checkbox", { name: /Read reports/ }).getAttribute("aria-checked")).toBe(
      "true",
    );
    expect(view.getByText("Legacy.Export")).toBeTruthy();
    fireEvent.change(view.getByPlaceholderText("apikeys.scopesPanel.searchPlaceholder"), {
      target: { value: "READ" },
    });
    fireEvent.click(view.getByText("apikeys.scopesPanel.clearVisible"));
    fireEvent.click(view.getByText("common.saveChanges"));
    await waitFor(() => expect(save).toHaveBeenCalledWith("Reports.Write,Legacy.Export"));
  });

  it("retains original spelling and emits each grant once only after a membership change", async () => {
    const save = vi.fn().mockResolvedValue(true);
    const view = render(
      <ApiKeyScopesPanel
        detail={detail.copyWith({ scopes: "Reports.Read,reports.read,Legacy.Export" })}
        permissions={[...permissions, { id: "3", code: "REPORTS.READ", nameEn: "Read reports" }]}
        canUpdate
        isUpdating={false}
        onUpdateScopes={save}
      />,
    );
    fireEvent.click(view.getByText("apikeys.scopesPanel.edit"));
    expect(view.getAllByRole("checkbox")).toHaveLength(2);
    fireEvent.click(view.getByText("common.saveChanges"));
    expect(save).not.toHaveBeenCalled();
    fireEvent.click(view.getByText("apikeys.scopesPanel.selectVisible"));
    fireEvent.click(view.getByText("common.saveChanges"));
    await waitFor(() =>
      expect(save).toHaveBeenCalledWith("Reports.Read,Legacy.Export,reports.write"),
    );
  });

  it("allows searching assigned permissions without update access and honors scope restrictions", () => {
    const props = {
      detail,
      permissions,
      canUpdate: false,
      isUpdating: false,
      onUpdateScopes: vi.fn(),
    };
    const view = render(<ApiKeyScopesPanel {...props} />);
    expect(view.queryByText("apikeys.scopesPanel.edit")).toBeNull();
    fireEvent.change(view.getByPlaceholderText("apikeys.scopesPanel.searchPlaceholder"), {
      target: { value: "legacy" },
    });
    expect(view.queryByText("reports.read")).toBeNull();
    expect(view.getByText("legacy.export")).toBeTruthy();
    restricted.add("scopes");
    view.rerender(<ApiKeyScopesPanel {...props} canUpdate />);
    expect(view.queryByText("legacy.export")).toBeNull();
    expect(view.queryByText("apikeys.scopesPanel.edit")).toBeNull();
  });
  it("makes label toggles inert while pending and submits an explicit empty scope list only on Save", async () => {
    const save = vi.fn().mockResolvedValue(false);
    const props = {
      detail: detail.copyWith({ scopes: "reports.read" }),
      permissions,
      canUpdate: true,
      onUpdateScopes: save,
    };
    const view = render(<ApiKeyScopesPanel {...props} isUpdating={false} />);
    fireEvent.click(view.getByText("apikeys.scopesPanel.edit"));
    const read = view.getByRole("checkbox", { name: /Read reports/ });
    view.rerender(<ApiKeyScopesPanel {...props} isUpdating />);
    fireEvent.click(view.getByText("Read reports"));
    expect(read.getAttribute("aria-checked")).toBe("true");
    view.rerender(<ApiKeyScopesPanel {...props} isUpdating={false} />);
    fireEvent.click(view.getByText("Read reports"));
    expect(read.getAttribute("aria-checked")).toBe("false");
    expect(view.getByText("apikeys.scopesPanel.noAccess")).toBeTruthy();
    expect(save).not.toHaveBeenCalled();
    fireEvent.click(view.getByText("common.saveChanges"));
    await waitFor(() => expect(save).toHaveBeenCalledWith(""));
    expect(read.getAttribute("aria-checked")).toBe("false");
    fireEvent.click(view.getByText("common.cancel"));
    expect(view.getByText("reports.read")).toBeTruthy();
  });

  it.each([
    detail.copyWith({ revokedAt: "2026-01-01T00:00:00Z" }),
    detail.copyWith({ expiresAt: "2001-01-01T00:00:00Z" }),
  ])("keeps inactive keys read-only even with an update grant", (inactive) => {
    const view = render(
      <>
        <ApiKeySettingsPanel detail={inactive} canUpdate isUpdating={false} onUpdate={vi.fn()} />
        <ApiKeyScopesPanel
          detail={inactive}
          permissions={permissions}
          canUpdate
          isUpdating={false}
          onUpdateScopes={vi.fn()}
        />
      </>,
    );
    expect(view.queryByText("apikeys.settings.edit")).toBeNull();
    expect(view.queryByText("apikeys.scopesPanel.edit")).toBeNull();
    expect(view.getByText("reports.read")).toBeTruthy();
  });
});
