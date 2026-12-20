import fs from "node:fs";
import path from "node:path";
import React, { useRef } from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ComposableRecordDetail } from "../ComposableRecordDetail";
import { RecordDisplayPreferencesPanel } from "../RecordDisplayPreferencesPanel";
import {
  buildScopedDraftKey,
  useFormLifecycleGuard,
  type SaveRecordOutcome,
} from "../useFormLifecycleGuard";
import type { RecordExperienceCapability, RecordSectionDescriptor } from "../types";

let mockDirection: "ltr" | "rtl" = "ltr";

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    language: mockDirection === "rtl" ? "ar" : "en",
    direction: mockDirection,
    setLanguage: vi.fn(),
    t: (key: string, params?: Record<string, string | number>) => {
      if (!params) return key;
      return Object.entries(params).reduce(
        (acc, [k, v]) => acc.replace(`{${k}}`, String(v)).replace(`{{${k}}}`, String(v)),
        key,
      );
    },
  }),
}));

const INVOICES_CAP: RecordExperienceCapability = {
  registryKey: "finance.invoices",
  allowedViewModes: ["full_page", "side_sheet"],
  allowedEditModes: ["full_page", "side_sheet"],
  domainDefaultView: "full_page",
  domainDefaultEdit: "full_page",
};

function installSessionStorage() {
  const backing = new Map<string, string>();
  Object.defineProperty(window, "sessionStorage", {
    configurable: true,
    value: {
      getItem: (k: string) => backing.get(k) ?? null,
      setItem: (k: string, v: string) => {
        backing.set(k, v);
      },
      removeItem: (k: string) => {
        backing.delete(k);
      },
      clear: () => backing.clear(),
    },
  });
}

function FormLifecycleHarness({
  tenantId = "tenant-a",
  actorId = "alice",
  recordId = "rec-1",
  disableDraftPersistence = false,
  onSave,
  onRevealHiddenField,
  onNavigateAway,
}: {
  tenantId?: string;
  actorId?: string;
  recordId?: string;
  disableDraftPersistence?: boolean;
  onSave: (
    values: { title: string; email: string },
    meta: { idempotencyKey: string },
  ) => Promise<SaveRecordOutcome>;
  onRevealHiddenField?: (field: string) => void;
  onNavigateAway: () => void;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const guard = useFormLifecycleGuard({
    tenantId,
    actorId,
    registryKey: "identity.customer-accounts",
    recordId,
    initialValues: { title: "Initial", email: "init@scripe.test" },
    disableDraftPersistence,
    onSave,
    onRevealHiddenField,
    formContainerRef: formRef,
  });

  return (
    <form ref={formRef}>
      <input
        name="title"
        aria-label="Title"
        aria-invalid={Boolean(guard.fieldErrors.title)}
        value={guard.values.title}
        onChange={(e) => guard.setFieldValue("title", e.target.value)}
      />
      <input
        name="email"
        aria-label="Email"
        aria-invalid={Boolean(guard.fieldErrors.email)}
        value={guard.values.email}
        onChange={(e) => guard.setFieldValue("email", e.target.value)}
      />
      <span data-testid="form-status">{guard.status}</span>
      <span data-testid="form-dirty">{guard.isDirty ? "dirty" : "clean"}</span>
      <span data-testid="form-conflict">{guard.conflict ? "has-conflict" : "no-conflict"}</span>
      <span data-testid="form-errors">{Object.keys(guard.fieldErrors).join(",")}</span>
      <button
        type="button"
        data-testid="try-leave-btn"
        onClick={() => guard.guardNavigation(onNavigateAway)}
      >
        Leave
      </button>
      <button
        type="button"
        data-testid="submit-btn"
        onClick={() => {
          void guard.submit();
        }}
      >
        Save
      </button>
      {guard.dirtyGuardDialog}
    </form>
  );
}

describe("useFormLifecycleGuard, ComposableRecordDetail & RecordDisplayPreferencesPanel — SCRIPE-820", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    installSessionStorage();
    mockDirection = "ltr";
  });

  it("enforces dirty-form ConfirmationDialog, save-and-switch ONLY after server success, validation error focus, and tenant+actor+record draft isolation", async () => {
    const confirmSpy = vi.spyOn(window, "confirm");
    const onNavigateAway = vi.fn();
    const onReveal = vi.fn();
    const onSave =
      vi.fn<
        (
          values: { title: string; email: string },
          meta: { idempotencyKey: string },
        ) => Promise<SaveRecordOutcome>
      >();

    // First attempt returns validation error on email -> MUST NOT navigate away & MUST reveal/focus email
    onSave.mockResolvedValueOnce({
      ok: false,
      fieldErrors: { email: "Invalid email format" },
    });

    const { rerender } = render(
      <FormLifecycleHarness
        onSave={onSave}
        onRevealHiddenField={onReveal}
        onNavigateAway={onNavigateAway}
      />,
    );

    const titleInput = screen.getByLabelText("Title");
    fireEvent.change(titleInput, { target: { value: "Updated Draft" } });
    expect(screen.getByTestId("form-dirty")).toHaveTextContent("dirty");

    // Draft is strictly scoped to (tenant-a + alice + identity.customer-accounts + rec-1)
    const draftKey = buildScopedDraftKey({
      tenantId: "tenant-a",
      actorId: "alice",
      registryKey: "identity.customer-accounts",
      recordId: "rec-1",
    });
    expect(window.sessionStorage.getItem(draftKey)).toContain("Updated Draft");

    // Attempting to leave opens accessible ConfirmationDialog (ZERO window.confirm())
    fireEvent.click(screen.getByTestId("try-leave-btn"));
    expect(confirmSpy).not.toHaveBeenCalled();
    expect(await screen.findByTestId("record-dirty-save-and-continue")).toBeInTheDocument();

    // Save & continue fails validation -> does NOT call onNavigateAway, preserves draft, reveals & focuses email
    await act(async () => {
      fireEvent.click(screen.getByTestId("record-dirty-save-and-continue"));
    });
    expect(onNavigateAway).not.toHaveBeenCalled();
    expect(onReveal).toHaveBeenCalledWith("email");
    expect(screen.getByLabelText("Title")).toHaveValue("Updated Draft");

    // Second attempt succeeds -> clears draft & navigates away!
    onSave.mockResolvedValueOnce({ ok: true });
    fireEvent.click(screen.getByTestId("try-leave-btn"));
    await act(async () => {
      fireEvent.click(await screen.findByTestId("record-dirty-save-and-continue"));
    });
    await waitFor(() => {
      expect(onNavigateAway).toHaveBeenCalledTimes(1);
    });
    expect(window.sessionStorage.getItem(draftKey)).toBeNull();

    // Cross-record / cross-tenant conflict & fieldErrors purge: Record A's 409 conflict + errors NEVER leak into Record B / Tenant B
    onSave.mockResolvedValueOnce({
      ok: false,
      conflict: {
        rowVersion: "v9",
        diffs: [
          {
            field: "title",
            label: "Title",
            previousValue: "Initial",
            serverValue: "Server A",
            draftValue: "Tenant A Secret",
          },
        ],
      },
    });
    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Tenant A Secret" } });
    await act(async () => {
      fireEvent.click(screen.getByTestId("submit-btn"));
    });
    expect(screen.getByTestId("form-status")).toHaveTextContent("conflict");
    expect(screen.getByTestId("form-conflict")).toHaveTextContent("has-conflict");

    rerender(
      <FormLifecycleHarness
        tenantId="tenant-b"
        actorId="alice"
        recordId="rec-1"
        onSave={onSave}
        onNavigateAway={onNavigateAway}
      />,
    );
    expect(screen.getByLabelText("Title")).toHaveValue("Initial");
    expect(screen.getByTestId("form-status")).toHaveTextContent("idle");
    expect(screen.getByTestId("form-conflict")).toHaveTextContent("no-conflict");
    expect(screen.getByTestId("form-errors")).toHaveTextContent("");

    // Sensitive record with disableDraftPersistence writes 0 sessionStorage entries
    rerender(
      <FormLifecycleHarness
        tenantId="tenant-c"
        actorId="alice"
        recordId="secret-1"
        disableDraftPersistence
        onSave={onSave}
        onNavigateAway={onNavigateAway}
      />,
    );
    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Top Secret" } });
    const sensitiveKey = buildScopedDraftKey({
      tenantId: "tenant-c",
      actorId: "alice",
      registryKey: "identity.customer-accounts",
      recordId: "secret-1",
    });
    expect(window.sessionStorage.getItem(sensitiveKey)).toBeNull();
  });

  it("renders ComposableRecordDetail with independent section error/retry, locked mandatory sections, 409 conflict diff, and Arabic RTL <bdi> isolation", () => {
    mockDirection = "rtl";
    const onRetryRelated = vi.fn();
    const onReloadConflict = vi.fn();
    const onRetryConflict = vi.fn();

    const sections: RecordSectionDescriptor[] = [
      {
        id: "core-identity",
        title: "الهوية الأساسية",
        mandatory: true,
        status: "ready",
        content: <div data-testid="mandatory-body">Mandatory Identity Content</div>,
      },
      {
        id: "related-orders",
        title: "الطلبات المرتبطة",
        mandatory: false,
        status: "error",
        errorMessage: "Failed to fetch orders",
        onRetry: onRetryRelated,
        content: null,
      },
      {
        id: "audit-trail",
        title: "سجل التدقيق",
        mandatory: false,
        status: "denied",
        content: null,
      },
      {
        id: "docs-loading",
        title: "المستندات",
        mandatory: false,
        status: "loading",
        content: null,
      },
    ];

    render(
      <ComposableRecordDetail
        record={{ id: "ATH-00124" }}
        title="عمر حسن"
        code="ATH-00124"
        avatarInitials="عح"
        metrics={[{ id: "m1", label: "المعدل", value: "96%", isLtrToken: true }]}
        sections={sections}
        initialSectionPreferences={{
          // Attempt to hide a mandatory section -> MUST be ignored!
          hiddenOptionalIds: ["core-identity"],
        }}
        conflict={{
          rowVersion: "v4",
          diffs: [
            {
              field: "department",
              label: "القسم",
              previousValue: "Operations",
              serverValue: "Finance",
              draftValue: "Academy",
            },
          ],
        }}
        onReloadServerConflict={onReloadConflict}
        onRetryDraftConflict={onRetryConflict}
      />,
    );

    const root = screen.getByTestId("composable-record-detail");
    expect(root).toHaveAttribute("dir", "rtl");

    // Record ID isolated inside <bdi dir="ltr">
    const codeBdi = screen.getByTestId("record-identity-code").querySelector("bdi");
    expect(codeBdi).toHaveAttribute("dir", "ltr");
    expect(codeBdi).toHaveTextContent("ATH-00124");

    // Mandatory section CANNOT be hidden and exposes NO hide button
    expect(screen.getByTestId("mandatory-body")).toBeInTheDocument();
    expect(screen.queryByTestId("record-section-hide-core-identity")).not.toBeInTheDocument();

    // Failed optional section recovers independently with Retry while mandatory section stays intact
    expect(screen.getByTestId("record-section-error-related-orders")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("record-section-retry-related-orders"));
    expect(onRetryRelated).toHaveBeenCalledTimes(1);

    // Denied section renders clean restricted notice; Loading section uses HTML5-valid aria-busy + <output>
    expect(screen.getByTestId("record-section-denied-audit-trail")).toBeInTheDocument();
    const loadingRegion = screen.getByTestId("record-section-loading-docs-loading");
    expect(loadingRegion).toHaveAttribute("aria-busy", "true");
    expect(loadingRegion.querySelector("output")).toBeInTheDocument();

    // Optional section can be hidden, reordering skips hidden siblings cleanly, and restore brings it back
    fireEvent.click(screen.getByTestId("record-section-hide-audit-trail"));
    expect(screen.queryByTestId("record-section-audit-trail")).not.toBeInTheDocument();
    // Moving related-orders down skips hidden audit-trail and swaps directly with docs-loading
    fireEvent.click(screen.getByTestId("record-section-down-related-orders"));
    const renderedIds = Array.from(root.querySelectorAll<HTMLElement>("[data-section-status]")).map(
      (el) => el.getAttribute("data-testid"),
    );
    expect(renderedIds).toEqual([
      "record-section-core-identity",
      "record-section-docs-loading",
      "record-section-related-orders",
    ]);
    fireEvent.click(screen.getByTestId("record-restore-sections-btn"));
    expect(screen.getByTestId("record-section-audit-trail")).toBeInTheDocument();

    // 409 Conflict Banner renders diff + Reload & Retry CTAs
    const conflictBanner = screen.getByTestId("record-form-conflict-banner");
    expect(conflictBanner).toHaveTextContent("Finance");
    expect(conflictBanner).toHaveTextContent("Academy");
    fireEvent.click(screen.getByTestId("record-conflict-reload-btn"));
    expect(onReloadConflict).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByTestId("record-conflict-retry-btn"));
    expect(onRetryConflict).toHaveBeenCalledTimes(1);
  });

  it("enforces two-scope separation in RecordDisplayPreferencesPanel (Apply/Cancel/Reset/Inherit) and logical/contrast CSS invariants", async () => {
    const onApplyGlobal = vi.fn();
    const onApplyRegistry = vi.fn();
    const onResetOverride = vi.fn();
    const onCancel = vi.fn();

    const { rerender } = render(
      <RecordDisplayPreferencesPanel
        scope="global"
        globalPreferences={{ viewMode: "adaptive", editMode: "adaptive" }}
        onApplyGlobal={onApplyGlobal}
        onCancel={onCancel}
      />,
    );

    // Cancel performs 0 writes
    fireEvent.click(screen.getByTestId("global-prefs-cancel-btn"));
    expect(onApplyGlobal).not.toHaveBeenCalled();
    expect(onCancel).toHaveBeenCalledTimes(1);

    // Registry scope displays read-only Global readout + non-mutating link to /account/preferences#record-display
    rerender(
      <RecordDisplayPreferencesPanel
        scope="registry"
        registryLabel="Invoices"
        capability={INVOICES_CAP}
        globalPreferences={{ viewMode: "split_view", editMode: "dialog" }}
        registryOverride={{ viewMode: "side_sheet", editMode: "inherit" }}
        onApplyRegistry={onApplyRegistry}
        onResetOverride={onResetOverride}
        onCancel={onCancel}
      />,
    );

    expect(screen.getByTestId("registry-global-readout")).toBeInTheDocument();
    expect(screen.getByTestId("registry-global-account-link")).toHaveAttribute(
      "href",
      "/account/preferences#record-display",
    );

    // Reset override calls onResetOverride cleanly without mutating global
    await act(async () => {
      fireEvent.click(screen.getByTestId("registry-prefs-reset-btn"));
    });
    expect(onResetOverride).toHaveBeenCalledTimes(1);
    expect(onApplyGlobal).not.toHaveBeenCalled();

    // Verify CSS module adheres to 100% logical CSS, Nexus semantic tokens, 44px touch floor, RTL & dual reduced-motion
    const cssPath = path.resolve(
      process.cwd(),
      "src/core/record-experience/record-experience.module.css",
    );
    const css = fs.readFileSync(cssPath, "utf-8").replace(/\/\*[\s\S]*?\*\//g, "");
    expect(css).not.toMatch(/\b(margin-left|margin-right|padding-left|padding-right)\b/);
    expect(css).not.toContain("#d45656");
    expect(css).not.toContain("backdrop-filter");
    expect(css).toContain("min-height: 44px");
    expect(css).toContain(".sectionTitleGroup button");
    expect(css).toContain("textarea");
    expect(css).toContain("letter-spacing: 0 !important");
    expect(css).toContain("prefers-reduced-motion: reduce");
    expect(css).toContain('[data-reduced-motion="true"]');
  });

  it("keeps ungrouped mandatory sections visible with tabs, localizes tab labels, scopes section DOM IDs per instance, honors false preference callback, and isolates in-flight saves across scope changes and mid-save edits", async () => {
    // 1. Ungrouped mandatory section stays visible above tabs + localized tab labels + instance-scoped DOM IDs
    const tabbedSections: RecordSectionDescriptor[] = [
      {
        id: "summary",
        title: "Identity",
        mandatory: true,
        status: "ready",
        content: <div data-testid="ungrouped-mandatory">Always Visible</div>,
      },
      {
        id: "rel",
        title: "Related Items",
        tab: "related",
        status: "ready",
        content: <div>Related Body</div>,
      },
      {
        id: "docs",
        title: "Files",
        tab: "documents",
        tabLabel: "Custom Docs Label",
        status: "ready",
        content: <div>Docs Body</div>,
      },
    ];

    render(
      <div>
        <ComposableRecordDetail record={{ id: "1" }} title="First" sections={tabbedSections} />
        <ComposableRecordDetail record={{ id: "2" }} title="Second" sections={tabbedSections} />
      </div>,
    );

    expect(screen.getAllByTestId("ungrouped-mandatory")).toHaveLength(2);
    expect(screen.getAllByTestId("record-tab-related")[0]).toHaveTextContent(
      "recordExperience.detail.tabs.related",
    );
    expect(screen.getAllByTestId("record-tab-documents")[0]).toHaveTextContent("Custom Docs Label");

    // Two instances with identical section.id === "summary" MUST have distinct aria-labelledby IDs
    const summaries = screen.getAllByTestId("record-section-summary");
    expect(summaries[0].getAttribute("aria-labelledby")).not.toBe(
      summaries[1].getAttribute("aria-labelledby"),
    );

    // 2. RecordDisplayPreferencesPanel accepts Promise<boolean> returning false and keeps draft intact
    const refusedReset = vi.fn(async () => false);
    const onOpenChange = vi.fn();
    render(
      <RecordDisplayPreferencesPanel
        scope="registry"
        registryLabel="Invoices"
        capability={INVOICES_CAP}
        globalPreferences={{ viewMode: "adaptive", editMode: "adaptive" }}
        registryOverride={{ viewMode: "side_sheet", editMode: "inherit" }}
        onApplyRegistry={async () => false}
        onResetOverride={refusedReset}
        onOpenChange={onOpenChange}
      />,
    );
    await act(async () => {
      fireEvent.click(screen.getByTestId("registry-prefs-reset-btn"));
    });
    expect(refusedReset).toHaveBeenCalledTimes(1);
    expect(onOpenChange).not.toHaveBeenCalled();

    // 3. In-flight save isolation across scope change + submittedValues baseline when user edits mid-save
    let resolveSaveA!: (outcome: SaveRecordOutcome) => void;
    const saveMock = vi.fn(
      () =>
        new Promise<SaveRecordOutcome>((resolve) => {
          resolveSaveA = resolve;
        }),
    );

    const { rerender } = render(
      <FormLifecycleHarness
        tenantId="tenant-a"
        actorId="alice"
        recordId="rec-A"
        onSave={saveMock}
        onNavigateAway={vi.fn()}
      />,
    );

    // Edit Record A and start saving (in-flight), then type a newer edit BEFORE server resolves
    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Submitted V1" } });
    fireEvent.click(screen.getByTestId("submit-btn"));
    expect(screen.getByTestId("form-status")).toHaveTextContent("submitting");
    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Unsaved V2" } });

    await act(async () => {
      resolveSaveA({ ok: true });
    });
    // Baseline became "Submitted V1", NOT "Unsaved V2", so form remains dirty with "Unsaved V2"
    expect(screen.getByTestId("form-dirty")).toHaveTextContent("dirty");
    expect(screen.getByLabelText("Title")).toHaveValue("Unsaved V2");

    // Start another in-flight save on Record A, switch to Record B, then settle Record A -> Record B stays unaffected!
    let resolveStaleA!: (outcome: SaveRecordOutcome) => void;
    saveMock.mockImplementationOnce(
      () =>
        new Promise<SaveRecordOutcome>((resolve) => {
          resolveStaleA = resolve;
        }),
    );
    fireEvent.click(screen.getByTestId("submit-btn"));

    rerender(
      <FormLifecycleHarness
        tenantId="tenant-a"
        actorId="alice"
        recordId="rec-B"
        onSave={saveMock}
        onNavigateAway={vi.fn()}
      />,
    );
    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Record B Edit" } });

    await act(async () => {
      resolveStaleA({
        ok: false,
        conflict: { rowVersion: "stale", diffs: [] },
      });
    });
    // Record A's stale conflict MUST NOT attach to Record B!
    expect(screen.getByTestId("form-conflict")).toHaveTextContent("no-conflict");
    expect(screen.getByTestId("form-status")).toHaveTextContent("editing");
    expect(screen.getByLabelText("Title")).toHaveValue("Record B Edit");
  });
});
