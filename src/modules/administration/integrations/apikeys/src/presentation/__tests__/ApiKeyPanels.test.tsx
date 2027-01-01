import "@testing-library/jest-dom/vitest";
import { ApiKeyScopeHistory } from "../components/ApiKeyScopeHistory";
import { act, fireEvent, render, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiKeyDetailMapper } from "../../data/mappers/ApiKeyDetailMapper";
import { ApiKeyMapper } from "../../data/mappers/ApiKeyMapper";
import type { ApiKeyDetailDto } from "../../data/models/ApiKeyDetailDto";
import { ApiKeyDetail } from "../../domain/entities/ApiKeyDetail";
import { ApiKeyHeroBand } from "../components/ApiKeyHeroBand";
import { ApiKeyDangerZone } from "../components/ApiKeyDangerZone";
import { useState, type ComponentProps } from "react";
import {
  ApiKeySettingsPanel as SettingsPanel,
  type SettingsDraft,
} from "../components/ApiKeySettingsPanel";
import { ApiKeyScopesPanel as ScopesPanel, type ScopeDraft } from "../components/ApiKeyScopesPanel";

function ApiKeySettingsPanel(props: Omit<ComponentProps<typeof SettingsPanel>, "draftState">) {
  const state = useState<SettingsDraft | null>(null);
  return <SettingsPanel {...props} draftState={state} />;
}

function ApiKeyScopesPanel(props: Omit<ComponentProps<typeof ScopesPanel>, "draftState">) {
  const state = useState<ScopeDraft | null>(null);
  return <ScopesPanel {...props} draftState={state} />;
}

const restricted = vi.hoisted(() => new Set<string>());
vi.mock("@core/routing/navigation", () => ({ useRouter: () => ({}) }));
vi.mock("@core/hooks/use-restricted-fields", () => ({
  useIsFieldRestricted: (resource: string) => (field: string) =>
    restricted.has(resource + "." + field) ||
    (resource === "integrations" && restricted.has(field)),
}));
vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string, bounds?: { min: string; max: string }) =>
      bounds ? key + " " + bounds.min + "–" + bounds.max : key,
    language: "en",
  }),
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

  function projected(fields: Partial<ApiKeyDetailDto> = {}) {
    return new ApiKeyDetail(
      ApiKeyDetailMapper.toDetailEntity({
        id: detail.id,
        name: detail.name,
        prefix: detail.prefix,
        createdAt: detail.createdAt,
        isActive: true,
        expiresAt: null,
        revokedAt: null,
        monthlyQuota: 0,
        burstAllowancePercent: null,
        totalHits: 0,
        totalSuccessHits: 0,
        totalFailureHits: 0,
        lastUsedAt: null,
        lastUsedFromIp: null,
        scopeChanges: [],
        ...fields,
      }),
    );
  }

  it("keeps omitted settings unknown while preserving a zero quota and an explicit unset limit", () => {
    const view = render(
      <ApiKeySettingsPanel
        detail={projected({ rateLimitPerMinute: null })}
        canUpdate
        isUpdating={false}
        onUpdate={vi.fn()}
      />,
    );
    expect(view.getByText("0")).toBeVisible();
    expect(view.getByText("apikeys.settings.notSet")).toBeVisible();
    expect(view.getAllByText("apikeys.status.unknown")).toHaveLength(3);
    fireEvent.click(view.getByText("apikeys.settings.edit"));
    expect(view.queryByLabelText("apikeys.settings.resetDay")).toBeNull();
    expect(view.queryByLabelText("apikeys.settings.desc")).toBeNull();
    expect(view.getByLabelText("apikeys.settings.rateLimit")).toBeVisible();
  });

  it("drops pending changes for fields omitted on refresh", async () => {
    const save = vi.fn().mockResolvedValue(true);
    const panel = (record: ApiKeyDetail) => (
      <ApiKeySettingsPanel detail={record} canUpdate isUpdating={false} onUpdate={save} />
    );
    const view = render(panel(detail));
    fireEvent.click(view.getByText("apikeys.settings.edit"));
    fireEvent.change(view.getByLabelText("apikeys.settings.resetDay"), { target: { value: "5" } });
    fireEvent.change(view.getByLabelText("apikeys.settings.name"), {
      target: { value: "Changed" },
    });
    view.rerender(panel(projected()));
    expect(view.queryByLabelText("apikeys.settings.resetDay")).toBeNull();
    fireEvent.click(view.getByText("common.saveChanges"));
    await waitFor(() => expect(save).toHaveBeenCalledWith({ name: "Changed" }));
  });

  it("distinguishes a missing grant set from an explicitly empty grant set", () => {
    const panel = (record: ApiKeyDetail) => (
      <ApiKeyScopesPanel
        detail={record}
        permissions={permissions}
        canUpdate
        isUpdating={false}
        onUpdateScopes={vi.fn()}
      />
    );
    const view = render(panel(projected()));
    expect(view.getByText("apikeys.status.unknown")).toBeVisible();
    expect(view.queryByText("0")).toBeNull();
    expect(view.queryByText("apikeys.scopesPanel.edit")).toBeNull();
    expect(view.queryByText("apikeys.scopesPanel.empty")).toBeNull();
    view.rerender(panel(projected({ scopes: "" })));
    expect(view.getByText("0")).toBeVisible();
    expect(view.getByText("apikeys.scopesPanel.empty")).toBeVisible();
  });
  it.each(["settings", "scopes"] as const)("moves focus into %s and back on cancel", (panel) => {
    const view = render(
      panel === "settings" ? (
        <ApiKeySettingsPanel detail={detail} canUpdate isUpdating={false} onUpdate={vi.fn()} />
      ) : (
        <ApiKeyScopesPanel
          detail={detail}
          permissions={permissions}
          canUpdate
          isUpdating={false}
          onUpdateScopes={vi.fn()}
        />
      ),
    );
    const trigger = () =>
      view.getByRole("button", {
        name: panel === "settings" ? "apikeys.settings.edit" : "apikeys.scopesPanel.edit",
      });
    trigger().focus();
    fireEvent.click(trigger());
    const first =
      panel === "settings"
        ? view.getByLabelText("apikeys.settings.name")
        : view.getByRole("searchbox");
    expect(first).toHaveFocus();
    const cancel = view.getByRole("button", { name: "common.cancel" });
    cancel.focus();
    fireEvent.click(cancel);
    expect(trigger()).toHaveFocus();
  });

  it("focuses the first permitted field and restores the trigger after a confirmed save", async () => {
    restricted.add("name");
    const save = vi.fn().mockResolvedValue(true);
    const view = render(
      <ApiKeySettingsPanel detail={detail} canUpdate isUpdating={false} onUpdate={save} />,
    );
    fireEvent.click(view.getByText("apikeys.settings.edit"));
    const field = view.getByLabelText("apikeys.settings.desc");
    expect(field).toHaveFocus();
    fireEvent.change(field, { target: { value: "Updated" } });
    fireEvent.click(view.getByText("common.saveChanges"));
    await waitFor(() =>
      expect(view.getByRole("button", { name: "apikeys.settings.edit" })).toHaveFocus(),
    );
  });

  it("does not take focus from a different panel while a save finishes", async () => {
    const pending = Promise.withResolvers<boolean>();
    const view = render(
      <>
        <ApiKeySettingsPanel
          detail={detail}
          canUpdate
          isUpdating={false}
          onUpdate={() => pending.promise}
        />
        <ApiKeyScopesPanel
          detail={detail}
          permissions={permissions}
          canUpdate
          isUpdating={false}
          onUpdateScopes={vi.fn()}
        />
      </>,
    );
    fireEvent.click(view.getByText("apikeys.settings.edit"));
    fireEvent.change(view.getByLabelText("apikeys.settings.name"), {
      target: { value: "Updated" },
    });
    fireEvent.click(view.getByText("common.saveChanges"));
    const other = view.getByRole("button", { name: "apikeys.scopesPanel.edit" });
    other.focus();
    pending.resolve(true);
    await view.findByRole("button", { name: "apikeys.settings.edit" });
    expect(other).toHaveFocus();
  });

  it("ignores an old save after the editor loses access and is reopened", async () => {
    const pending = Promise.withResolvers<boolean>();
    const panel = (canUpdate: boolean) => (
      <ApiKeySettingsPanel
        detail={detail}
        canUpdate={canUpdate}
        isUpdating={false}
        onUpdate={() => pending.promise}
      />
    );
    const view = render(panel(true));
    fireEvent.click(view.getByText("apikeys.settings.edit"));
    fireEvent.change(view.getByLabelText("apikeys.settings.name"), {
      target: { value: "Updated" },
    });
    fireEvent.click(view.getByText("common.saveChanges"));
    view.rerender(panel(false));
    view.rerender(panel(true));
    const field = view.getByLabelText("apikeys.settings.name");
    field.focus();
    await act(async () => pending.resolve(true));
    expect(field).toHaveFocus();
  });

  it("withholds stale status and prefix while checking the key", () => {
    const header = (verifying: boolean) => (
      <ApiKeyHeroBand
        detail={detail}
        verifying={verifying}
        isRotating={false}
        rotationUnconfirmed={false}
        headingRef={null}
        onRotate={vi.fn()}
        onRevoke={vi.fn()}
        canRotate
        canRevoke
      />
    );
    const view = render(header(true));
    expect(view.queryByText("apikeys.status.active")).toBeNull();
    expect(view.queryByText("apikeys.prefix")).toBeNull();
    expect(view.getByText("apikeys.status.unknown")).toBeVisible();
    view.rerender(header(false));
    expect(view.getByText("apikeys.status.active")).toBeVisible();
    expect(view.getByText("apikeys.prefix")).toBeVisible();
  });

  it("shows only dated grant changes and respects the nested field restrictions", () => {
    const record = detail.copyWith({
      scopeChanges: [
        {
          changedAt: "2026-02-10T07:30:00Z",
          changedByUserName: "Private reviewer",
          previousScopes: "A,b,c",
          newScopes: "a,d",
        },
      ],
    });
    const renderHistory = () => <ApiKeyScopeHistory detail={record} />;
    const { container, rerender } = render(renderHistory());
    expect(container.querySelector("time")).toHaveAttribute("datetime", "2026-02-10T07:30:00.000Z");
    expect(container).toHaveTextContent("+1");
    expect(container).toHaveTextContent("−2");
    expect(container).not.toHaveTextContent("Private reviewer");
    for (const field of [
      "apikeys.scopeChanges",
      "integrations.scopes",
      "apikeys.scopeChanges.newScopes",
      "integrations.changedAt",
      "apikeys.previousScopes",
    ]) {
      restricted.clear();
      restricted.add(field);
      rerender(renderHistory());
      expect(container).toBeEmptyDOMElement();
    }
  });

  it.each([
    [{}, "unknown"],
    [{ isActive: null, expiresAt: null, revokedAt: null }, "unknown"],
    [{ isActive: true, revokedAt: null }, "unknown"],
    [{ isActive: true, expiresAt: null }, "unknown"],
    [{ isActive: false, expiresAt: null, revokedAt: null }, "unknown"],
    [{ isActive: true, expiresAt: "invalid", revokedAt: null }, "unknown"],
    [{ isActive: false, expiresAt: null, revokedAt: "invalid" }, "unknown"],
    [{ isActive: false, expiresAt: "2020-01-01T00:00:00Z", revokedAt: null }, "expired"],
    [{ isActive: false, expiresAt: null, revokedAt: "2020-01-01T00:00:00Z" }, "revoked"],
    [{ isActive: true, expiresAt: null, revokedAt: null }, "active"],
  ] as const)(
    "uses the same authoritative lifecycle in both key views for %o",
    (fields, status) => {
      const dto = { id: "key", ...fields } as ApiKeyDetailDto;
      const mapped = new ApiKeyDetail(ApiKeyDetailMapper.toDetailEntity(dto));
      expect(mapped.status).toBe(status);
      expect(ApiKeyMapper.toEntity(dto).status).toBe(status);
      if (!("expiresAt" in fields)) expect(mapped.expiresAt).toBeUndefined();
    },
  );

  it("preserves omitted vs null vs zero vs empty array on detail projection", () => {
    const omitted = new ApiKeyDetail(
      ApiKeyDetailMapper.toDetailEntity({
        id: "key",
        name: "Partial",
        prefix: "demo",
        createdAt: "2026-01-01T00:00:00Z",
        lastUsedAt: null,
        lastUsedFromIp: null,
      }),
    );
    expect(omitted.burstAllowancePercent).toBeUndefined();
    expect(omitted.totalHits).toBeUndefined();
    expect(omitted.totalSuccessHits).toBeUndefined();
    expect(omitted.totalFailureHits).toBeUndefined();
    expect(omitted.scopeChanges).toBeUndefined();
    expect(omitted.successRate).toBeNull();

    const explicit = projected({
      burstAllowancePercent: null,
      totalHits: 0,
      totalSuccessHits: 0,
      totalFailureHits: 0,
      scopeChanges: [],
    });
    expect(explicit.burstAllowancePercent).toBeNull();
    expect(explicit.totalHits).toBe(0);
    expect(explicit.totalSuccessHits).toBe(0);
    expect(explicit.totalFailureHits).toBe(0);
    expect(explicit.scopeChanges).toEqual([]);
    expect(explicit.successRate).toBe(0);
  });

  it("sanitizes negative or non-finite chart and activity metrics without NaN", () => {
    const point = ApiKeyDetailMapper.toChartPoint({
      period: "2026-01-01T00:00:00Z",
      totalHits: -5,
      successHits: Number.NaN,
      failureHits: 1.5,
      avgResponseTimeMs: Number.POSITIVE_INFINITY,
    });
    expect(point).toEqual({
      period: "2026-01-01T00:00:00Z",
      totalHits: 0,
      successHits: 0,
      failureHits: 0,
      avgResponseTimeMs: 0,
    });

    const entry = ApiKeyDetailMapper.toActivityEntry({
      id: "log-1",
      endpoint: "/v1/integrations/apikeys",
      method: "GET",
      statusCode: -1,
      responseTimeMs: Number.NaN,
      ipAddress: null,
      requestedAt: "2026-01-01T00:00:00Z",
    });
    expect(entry.statusCode).toBe(0);
    expect(entry.responseTimeMs).toBe(0);
  });

  it("aligns entity isExpired and isRevoked getters with apiKeyStatus for unknown lifecycle", () => {
    const past = "2020-01-01T00:00:00Z";
    const unknownRevocation = {
      id: "key",
      name: "Unknown",
      prefix: "demo",
      createdAt: "2020-01-01T00:00:00Z",
      expiresAt: past,
      revokedAt: undefined,
      isActive: true,
    };
    const listEntity = ApiKeyMapper.toEntity(unknownRevocation);
    const detailEntity = new ApiKeyDetail(
      ApiKeyDetailMapper.toDetailEntity({
        ...unknownRevocation,
        lastUsedAt: null,
        lastUsedFromIp: null,
      }),
    );
    expect(listEntity.status).toBe("unknown");
    expect(listEntity.isExpired).toBe(false);
    expect(listEntity.isRevoked).toBe(false);
    expect(detailEntity.status).toBe("unknown");
    expect(detailEntity.isExpired).toBe(false);
    expect(detailEntity.isRevoked).toBe(false);
  });

  it.each(["apikeys", "integrations"])(
    "does not expose status in the header when %s hides revocation",
    (resource) => {
      restricted.add(resource + ".revokedAt");
      const view = render(
        <ApiKeyHeroBand
          detail={detail}
          isRotating={false}
          rotationUnconfirmed={false}
          headingRef={null}
          onRotate={vi.fn()}
          onRevoke={vi.fn()}
          canRotate
          canRevoke
        />,
      );
      expect(view.queryByText("apikeys.status.active")).toBeNull();
      expect(view.queryByText("apikeys.rotateKey")).toBeNull();
      expect(view.queryByText("apikeys.revoke")).toBeNull();
      expect(view.getByText("apikeys.createdAt")).toBeTruthy();
    },
  );

  it.each(["integrations", "apikeys"])(
    "honors %s restrictions in the heading, editor, scopes and removal prompt",
    async (resource) => {
      for (const field of ["name", "prefix", "scopes"]) restricted.add(resource + "." + field);
      const save = vi.fn().mockResolvedValue(true);
      const view = render(
        <>
          <ApiKeyHeroBand
            detail={detail}
            isRotating={false}
            rotationUnconfirmed={false}
            headingRef={null}
            onRotate={vi.fn()}
            onRevoke={vi.fn()}
            canRotate
            canRevoke
          />
          <ApiKeySettingsPanel detail={detail} canUpdate isUpdating={false} onUpdate={save} />
          <ApiKeyScopesPanel
            detail={detail}
            canUpdate
            isUpdating={false}
            permissions={permissions}
            onUpdateScopes={vi.fn()}
          />
          <ApiKeyDangerZone
            detail={detail}
            canRevoke
            canDeletePermanently
            busy={false}
            onRevoke={vi.fn()}
            onDeletePermanently={vi.fn()}
          />
        </>,
      );
      expect(view.queryAllByText(detail.name)).toHaveLength(0);
      expect(view.getByRole("heading", { name: "apikeys.detailTitle" })).toBeTruthy();
      expect(view.queryByText("apikeys.prefix")).toBeNull();
      expect(view.queryByText("apikeys.scopesPanel.edit")).toBeNull();
      expect(view.queryByText("apikeys.dangerZone.deleteBtn")).toBeNull();
      fireEvent.click(view.getByText("apikeys.settings.edit"));
      expect(view.queryByLabelText("apikeys.settings.name")).toBeNull();
      fireEvent.change(view.getByLabelText("apikeys.settings.desc"), {
        target: { value: "New report" },
      });
      fireEvent.click(view.getByText("common.saveChanges"));
      await waitFor(() =>
        expect(save).toHaveBeenCalledExactlyOnceWith({ description: "New report" }),
      );
    },
  );

  it("links invalid names and each number to its own accepted range", () => {
    const save = vi.fn();
    const view = render(
      <ApiKeySettingsPanel detail={detail} canUpdate isUpdating={false} onUpdate={save} />,
    );
    fireEvent.click(view.getByText("apikeys.settings.edit"));
    const name = view.getByLabelText("apikeys.settings.name");
    fireEvent.change(name, { target: { value: "  " } });
    expect(name.getAttribute("aria-invalid")).toBe("true");
    expect(name.getAttribute("aria-describedby")).toBe(
      view.getByText("apikeys.settings.nameRequired").id,
    );
    fireEvent.change(name, { target: { value: "Daily" } });
    expect(view.queryByText("apikeys.settings.nameRequired")).toBeNull();
    for (const [label, value, range] of [
      ["rateLimit", "-1", "0–2,147,483,647"],
      ["quota", "1.5", "0–2,147,483,647"],
      ["resetDay", "29", "1–28"],
      ["alert", "101", "0–100"],
    ]) {
      const input = view.getByLabelText("apikeys.settings." + label);
      fireEvent.change(input, { target: { value } });
      expect(input.getAttribute("aria-invalid")).toBe("true");
      expect(input.getAttribute("aria-describedby")).toBe(
        view.getByText("apikeys.settings.integerRange " + range).id,
      );
      fireEvent.submit(input.closest("form")!);
      expect(save).not.toHaveBeenCalled();
      fireEvent.change(input, { target: { value: "1" } });
    }
  });

  it("shows family-wide network coverage only when the saved list is visible", () => {
    const key = detail.copyWith({ ipWhitelist: "0.0.0.0/0,2001:db8::/48" });
    const panel = () => (
      <ApiKeySettingsPanel detail={key} canUpdate isUpdating={false} onUpdate={vi.fn()} />
    );
    const view = render(panel());
    expect(view.getByText("apikeys.guide.openV4")).toBeVisible();
    expect(view.queryByText("apikeys.guide.openBoth")).not.toBeInTheDocument();
    fireEvent.click(view.getByText("apikeys.settings.edit"));
    expect(view.getByText("apikeys.guide.openV4")).toBeVisible();
    restricted.add("ipWhitelist");
    view.rerender(panel());
    expect(view.queryByText("apikeys.guide.openV4")).not.toBeInTheDocument();
    expect(view.queryByText("0.0.0.0/0")).not.toBeInTheDocument();
  });

  it("describes each submit with its own recovery guidance and labels only the actual save", () => {
    const panels = (busy: boolean) => (
      <>
        <ApiKeySettingsPanel
          detail={detail}
          canUpdate
          isUpdating={busy}
          recovery="Check settings"
          onUpdate={vi.fn()}
        />
        <ApiKeyScopesPanel
          detail={detail}
          canUpdate
          isUpdating={busy}
          isSaving={busy}
          permissions={permissions}
          recovery="Check scopes"
          onUpdateScopes={vi.fn()}
        />
      </>
    );
    const view = render(panels(false));
    fireEvent.click(view.getByText("apikeys.settings.edit"));
    fireEvent.click(view.getByText("apikeys.scopesPanel.edit"));
    view.rerender(panels(true));
    for (const [label, text] of [
      ["common.saveChanges", "Check settings"],
      ["common.saving", "Check scopes"],
    ]) {
      const button = view.getByText(label);
      const notice = view.getByText(text);
      expect(button.hasAttribute("disabled")).toBe(true);
      expect(button.getAttribute("aria-describedby")).toBe(notice.id);
      expect(button.closest("form")).toBe(notice.closest("form"));
    }
  });

  it("retains grants and retries only the unavailable catalog, distinguishing an empty catalog", () => {
    const retry = vi.fn();
    const save = vi.fn();
    const props = { detail, canUpdate: true, isUpdating: false, onUpdateScopes: save };
    const view = render(
      <ApiKeyScopesPanel
        {...props}
        permissions={permissions}
        catalogFailed
        onRetryCatalog={retry}
      />,
    );
    expect(view.getByText("reports.read")).toBeTruthy();
    expect(view.getByText("apikeys.scopesPanel.edit").hasAttribute("disabled")).toBe(true);
    fireEvent.click(view.getByText("apikeys.error.retry"));
    expect(retry).toHaveBeenCalledOnce();
    expect(save).not.toHaveBeenCalled();
    view.rerender(<ApiKeyScopesPanel {...props} permissions={[]} />);
    expect(view.getByText("apikeys.scopesPanel.catalogEmpty")).toBeTruthy();
    expect(view.queryByText("apikeys.error.retry")).toBeNull();
    expect(view.getByText("legacy.export")).toBeTruthy();
  });

  it("keeps rejected changes and submits only edited, visible values, including zero", async () => {
    restricted.add("description");
    const save = vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    const view = render(
      <ApiKeySettingsPanel detail={detail} canUpdate isUpdating={false} onUpdate={save} />,
    );
    expect(view.queryByText("Daily report")).toBeNull();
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
    fireEvent.click(view.getByRole("button", { name: /apikeys.guide.addressRemove/ }));
    fireEvent.submit(rate.closest("form")!);
    expect(save).not.toHaveBeenCalled();
    fireEvent.click(view.getByText("common.cancel"));
    expect(view.getByText("192.0.2.1")).toBeTruthy();
  });

  it("explains a paused refresh and preserves edits until the permissions reload", () => {
    const save = vi.fn();
    const panel = (paused: boolean) => (
      <ApiKeyScopesPanel
        detail={detail}
        permissions={permissions}
        canUpdate
        catalogPaused={paused}
        isLoading={paused}
        isUpdating={false}
        onUpdateScopes={save}
      />
    );
    const view = render(panel(false));
    fireEvent.click(view.getByText("apikeys.scopesPanel.edit"));
    fireEvent.click(view.getByRole("checkbox", { name: /Read reports/ }));
    view.rerender(panel(true));
    const notice = view.getByText("apikeys.guide.catalogPaused");
    expect(notice).toBeVisible();
    expect(notice.closest('[aria-busy="true"]')).toBeNull();
    const submit = view.getByText("common.saveChanges");
    expect(submit).toBeDisabled();
    fireEvent.submit(submit.closest("form")!);
    expect(save).not.toHaveBeenCalled();
    view.rerender(panel(false));
    expect(view.queryByText("apikeys.guide.catalogPaused")).toBeNull();
    expect(view.getByRole("checkbox", { name: /Read reports/ })).not.toBeChecked();
    expect(submit).toBeEnabled();
  });

  it("keeps a scoped search through refresh and never substitutes another group", () => {
    const save = vi.fn();
    const panel = (items: typeof permissions, isLoading = false) => (
      <ApiKeyScopesPanel
        detail={detail}
        permissions={items}
        isLoading={isLoading}
        canUpdate
        isUpdating={false}
        onUpdateScopes={save}
      />
    );
    const view = render(panel(permissions));
    fireEvent.click(view.getByText("apikeys.scopesPanel.edit"));
    fireEvent.click(view.getByRole("button", { name: /searchWithin/ }));
    const search = view.getByRole("searchbox");
    fireEvent.change(search, { target: { value: "read" } });
    view.rerender(panel(permissions, true));
    expect(view.getByRole("searchbox")).toBe(search);
    expect(search).toHaveFocus();
    expect(view.getByRole("checkbox", { name: /Read reports/ })).toBeDisabled();
    expect(view.getByText("common.saveChanges")).toBeDisabled();
    view.rerender(panel([{ id: "3", code: "activity.read", nameEn: "Read activity" }]));
    expect(search).toHaveValue("read");
    expect(view.queryByRole("checkbox")).toBeNull();
    fireEvent.click(view.getByRole("button", { name: /scopeGroups/ }));
    expect(view.getByRole("checkbox", { name: /Read activity/ })).toBeVisible();
    expect(save).not.toHaveBeenCalled();
  });

  it("returns focus to search when clearing the last visible selection", async () => {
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
    fireEvent.click(view.getByText("apikeys.scopesPanel.edit"));
    fireEvent.click(view.getByRole("button", { name: /scopeSelected/ }));
    const clear = view.getByText("apikeys.scopesPanel.clearVisible");
    clear.focus();
    fireEvent.click(clear);
    expect(view.getByRole("searchbox")).toHaveFocus();
    expect(save).not.toHaveBeenCalled();
    fireEvent.click(view.getByText("common.saveChanges"));
    await waitFor(() => expect(save).toHaveBeenCalledExactlyOnceWith("legacy.export"));
    await waitFor(() =>
      expect(view.getByRole("button", { name: "apikeys.scopesPanel.edit" })).toHaveFocus(),
    );
  });

  it("requires review when a pending selection disappears and keeps stored unlisted grants", async () => {
    const save = vi.fn().mockResolvedValue(true);
    const panel = (items: typeof permissions) => (
      <ApiKeyScopesPanel
        detail={detail}
        permissions={items}
        canUpdate
        isUpdating={false}
        onUpdateScopes={save}
      />
    );
    const view = render(panel(permissions));
    fireEvent.click(view.getByText("apikeys.scopesPanel.edit"));
    fireEvent.click(view.getByText("apikeys.scopesPanel.selectVisible"));
    fireEvent.click(view.getByText("Read reports"));
    view.rerender(panel(permissions.slice(0, 1)));
    expect(view.getByText("apikeys.scopesPanel.catalogChanged")).toBeTruthy();
    fireEvent.submit(view.getByText("common.saveChanges").closest("form")!);
    expect(save).not.toHaveBeenCalled();
    fireEvent.click(view.getByText("common.cancel"));
    fireEvent.click(view.getByText("apikeys.scopesPanel.edit"));
    fireEvent.click(view.getByText("apikeys.scopesPanel.clearVisible"));
    fireEvent.click(view.getByText("common.saveChanges"));
    await waitFor(() => expect(save).toHaveBeenCalledExactlyOnceWith("legacy.export"));
  });

  it.each(["", "reports.read"])("blocks a new permission on a key with scopes %j", (scopes) => {
    const save = vi.fn();
    const view = render(
      <ApiKeyScopesPanel
        detail={detail.copyWith({ scopes })}
        permissions={permissions}
        canUpdate
        isUpdating={false}
        onUpdateScopes={save}
      />,
    );
    fireEvent.click(view.getByText("apikeys.scopesPanel.edit"));
    fireEvent.click(view.getByRole("checkbox", { name: /Write reports/ }));
    const submit = view.getByText("common.saveChanges");
    expect(fireEvent.keyDown(view.getByRole("searchbox"), { key: "Enter" })).toBe(false);
    fireEvent.click(submit);
    fireEvent.submit(submit.closest("form")!);
    expect(save).not.toHaveBeenCalled();
    expect(submit).toBeDisabled();
    expect(submit).toHaveAccessibleDescription("apikeys.scopesPanel.approvalRequired");
    expect(view.getByRole("alert")).toHaveTextContent("apikeys.scopesPanel.approvalRequired");
  });

  it("blocks mixed replacements across searches until all additions are undone", async () => {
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
    fireEvent.click(view.getByText("apikeys.scopesPanel.edit"));
    fireEvent.click(view.getByRole("checkbox", { name: /Read reports/ }));
    fireEvent.click(view.getByRole("checkbox", { name: /Write reports/ }));
    fireEvent.change(view.getByRole("searchbox"), { target: { value: "missing" } });
    const summary = view.getByRole("region", { name: "apikeys.scopesPanel.pending" });
    expect(summary).toHaveTextContent(/added.*reports.write/i);
    expect(summary).toHaveTextContent(/removed.*reports.read/i);
    expect(summary).not.toHaveTextContent("legacy.export");
    expect(save).not.toHaveBeenCalled();
    const submit = view.getByText("common.saveChanges");
    fireEvent.submit(submit.closest("form")!);
    expect(save).not.toHaveBeenCalled();
    expect(submit).toBeDisabled();
    expect(view.getByText("apikeys.scopesPanel.approvalRequired")).toBeVisible();
    fireEvent.change(view.getByRole("searchbox"), { target: { value: "write" } });
    fireEvent.click(view.getByRole("checkbox", { name: /Write reports/ }));
    expect(view.queryByText("apikeys.scopesPanel.approvalRequired")).toBeNull();
    expect(submit).toBeEnabled();
    fireEvent.click(submit);
    await waitFor(() => expect(save).toHaveBeenCalledExactlyOnceWith("legacy.export"));
  });

  it("protects an open edit when the stored scope membership changes", () => {
    const save = vi.fn();
    const panel = (scopes: string) => (
      <ApiKeyScopesPanel
        detail={detail.copyWith({ scopes })}
        permissions={permissions}
        canUpdate
        isUpdating={false}
        onUpdateScopes={save}
      />
    );
    const view = render(panel("reports.read,legacy.export"));
    fireEvent.click(view.getByText("apikeys.scopesPanel.edit"));
    fireEvent.click(view.getByText("Read reports"));
    view.rerender(panel(" Legacy.Export , REPORTS.READ "));
    expect(view.getByText("common.saveChanges")).toBeEnabled();
    view.rerender(panel("reports.read"));
    expect(view.getByText("apikeys.scopesPanel.grantsChanged")).toBeVisible();
    expect(view.getByText("common.saveChanges")).toBeDisabled();
    fireEvent.submit(view.getByText("common.saveChanges").closest("form")!);
    expect(save).not.toHaveBeenCalled();
    fireEvent.click(view.getByText("common.cancel"));
    fireEvent.click(view.getByText("apikeys.scopesPanel.edit"));
    expect(view.getByRole("checkbox", { name: /Read reports/ })).toBeChecked();
  });

  it("counts retained codes in the available budget and never applies a partial bulk selection", () => {
    const kept = "a".repeat(185);
    const save = vi.fn();
    const view = render(
      <ApiKeyScopesPanel
        detail={detail.copyWith({ scopes: kept })}
        permissions={permissions}
        canUpdate
        isUpdating={false}
        onUpdateScopes={save}
      />,
    );
    fireEvent.click(view.getByText("apikeys.scopesPanel.edit"));
    expect(view.getByText("apikeys.scopesPanel.selectVisible")).toBeDisabled();
    expect(view.getByText("common.saveChanges")).toBeDisabled();
    fireEvent.click(view.getByText("Read reports"));
    expect(view.getByRole("checkbox", { name: /Write reports/ })).toBeDisabled();
    fireEvent.click(view.getByText("common.saveChanges"));
    expect(view.getByText("common.saveChanges")).toBeDisabled();
    expect(save).not.toHaveBeenCalled();
  });

  it("previews only the visible page of one resource and blocks bulk additions", () => {
    const save = vi.fn();
    const items = Array.from({ length: 8 }, (_, i) => ({
      code: "sales.read" + i,
      id: String(i),
      nameEn: "Sale " + i,
      resource: "sales",
    }));
    const view = render(
      <ApiKeyScopesPanel
        detail={detail}
        permissions={[...items, ...permissions]}
        canUpdate
        isUpdating={false}
        onUpdateScopes={save}
      />,
    );
    fireEvent.click(view.getByText("apikeys.scopesPanel.edit"));
    fireEvent.click(view.getAllByRole("button", { name: /searchWithin/ })[0]);
    expect(view.getAllByRole("checkbox")).toHaveLength(6);
    fireEvent.click(view.getByText("apikeys.scopesPanel.selectVisible"));
    const summary = view.getByRole("region", { name: "apikeys.scopesPanel.pending" });
    expect([...summary.querySelectorAll("bdi")].map((item) => item.textContent)).toEqual(
      items.slice(0, 6).map((item) => item.code),
    );
    const submit = view.getByText("common.saveChanges");
    expect(submit).toBeDisabled();
    fireEvent.submit(submit.closest("form")!);
    expect(save).not.toHaveBeenCalled();
  });

  it("edits only the visible matches while retaining hidden and unlisted scopes", async () => {
    const save = vi.fn().mockResolvedValue(true);
    const view = render(
      <ApiKeyScopesPanel
        detail={detail.copyWith({ scopes: "reports.read,legacy.export,reports.write" })}
        permissions={permissions}
        canUpdate
        isUpdating={false}
        onUpdateScopes={save}
      />,
    );
    expect(view.getByText("reports.write")).toBeVisible();
    expect(view.getByText("legacy.export")).toBeTruthy();
    fireEvent.click(view.getByText("apikeys.scopesPanel.edit"));
    fireEvent.change(view.getByPlaceholderText("apikeys.scopesPanel.searchPlaceholder"), {
      target: { value: "write" },
    });
    fireEvent.click(view.getByText("apikeys.scopesPanel.clearVisible"));
    fireEvent.click(view.getByText("common.saveChanges"));
    await waitFor(() => expect(save).toHaveBeenCalledExactlyOnceWith("reports.read,legacy.export"));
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
        detail={detail.copyWith({
          scopes: " Reports.Read ,reports.read,Legacy.Export,reports.write",
        })}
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
    fireEvent.click(view.getByText("Write reports"));
    fireEvent.click(view.getByText("common.saveChanges"));
    await waitFor(() => expect(save).toHaveBeenCalledExactlyOnceWith("Reports.Read,Legacy.Export"));
  });

  it("keeps a single scope readable and exposes search when choosing new permissions", () => {
    const view = render(
      <ApiKeyScopesPanel
        detail={detail.copyWith({ scopes: "reports.read" })}
        permissions={permissions}
        canUpdate
        isUpdating={false}
        onUpdateScopes={vi.fn()}
      />,
    );
    expect(view.getByText("reports.read")).toBeTruthy();
    expect(view.queryByRole("searchbox")).toBeNull();
    fireEvent.click(view.getByText("apikeys.scopesPanel.edit"));
    expect(view.getByRole("searchbox")).toBeTruthy();
  });

  it.each([0, 10])(
    "displays a configured %i percent burst without adding an edit control",
    (percent) => {
      const view = render(
        <ApiKeySettingsPanel
          detail={detail.copyWith({ burstAllowancePercent: percent })}
          canUpdate
          isUpdating={false}
          onUpdate={vi.fn()}
        />,
      );
      expect(view.getByText("apikeys.settings.burst")).toBeVisible();
      expect(view.getByText(String(percent) + "%")).toBeVisible();
      fireEvent.click(view.getByText("apikeys.settings.edit"));
      expect(view.queryByLabelText("apikeys.settings.burst")).toBeNull();
    },
  );

  it.each(["apikeys", "integrations"])(
    "does not infer a burst allowance from absent or restricted %s fields",
    (resource) => {
      const panel = (key: ApiKeyDetail) => (
        <ApiKeySettingsPanel detail={key} canUpdate={false} isUpdating={false} onUpdate={vi.fn()} />
      );
      const view = render(panel(detail));
      expect(view.getByText("10%")).toBeVisible();
      view.rerender(panel(detail.copyWith({ burstAllowancePercent: null })));
      expect(view.queryByText("apikeys.settings.burst")).toBeNull();
      expect(view.queryByText("0%")).toBeNull();
      for (const field of ["burstAllowancePercent", "rateLimitPerMinute"]) {
        restricted.clear();
        restricted.add(resource + "." + field);
        view.rerender(panel(detail));
        expect(view.queryByText("apikeys.settings.burst")).toBeNull();
        expect(view.queryByText("10%")).toBeNull();
      }
    },
  );

  it("keeps identity editing available when access limits are restricted", () => {
    for (const field of [
      "rateLimitPerMinute",
      "monthlyQuota",
      "quotaResetDay",
      "alertThresholdPercent",
      "ipWhitelist",
    ])
      restricted.add(field);
    const view = render(
      <ApiKeySettingsPanel detail={detail} canUpdate isUpdating={false} onUpdate={vi.fn()} />,
    );
    expect(view.queryByText("apikeys.settings.title")).toBeNull();
    expect(view.queryByText("192.0.2.1")).toBeNull();
    fireEvent.click(view.getByText("apikeys.settings.edit"));
    expect(view.getByLabelText("apikeys.settings.name")).toBeTruthy();
    expect(view.queryByLabelText("apikeys.settings.quota")).toBeNull();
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
    // Auto-hides the search bar when <= 5 scopes are assigned.
    expect(view.queryByPlaceholderText("apikeys.scopesPanel.searchPlaceholder")).toBeNull();
    view.rerender(
      <ApiKeyScopesPanel
        {...props}
        detail={detail.copyWith({
          scopes: "reports.read,legacy.export,bookings.read,events.read,members.read,webhooks.read",
        })}
      />,
    );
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
