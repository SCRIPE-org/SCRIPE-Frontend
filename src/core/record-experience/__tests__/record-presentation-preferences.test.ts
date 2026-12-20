import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearScopedRecordPreferences,
  createDefaultRecordDisplayPreferences,
  isProhibitedPresentationModeAction,
  readScopedRecordPreferences,
  resetRegistryOverride,
  resolveRecordEditPresentation,
  resolveRecordViewPresentation,
  sanitizeAmendmentAActions,
  updateGlobalRecordPreferences,
  updateRegistryRecordOverride,
  writeScopedRecordPreferences,
} from "../record-presentation-preferences";
import { useRecordPresentationPreference } from "../useRecordPresentationPreference";
import type { RecordActionDescriptor, RecordExperienceCapability } from "../types";

const USERS_CAPABILITY: RecordExperienceCapability = {
  registryKey: "identity.customer-accounts",
  allowedViewModes: ["full_page", "side_sheet", "split_view", "expanded_row", "dialog"],
  allowedEditModes: ["full_page", "side_sheet", "dialog"],
  domainDefaultView: "side_sheet",
  domainDefaultEdit: "side_sheet",
  minSplitWidth: 940,
  minExpandedRowWidth: 640,
};

const INVOICES_CAPABILITY: RecordExperienceCapability = {
  registryKey: "finance.invoices",
  allowedViewModes: ["full_page", "side_sheet"],
  allowedEditModes: ["full_page"],
  domainDefaultView: "full_page",
  domainDefaultEdit: "full_page",
  complexity: "rich",
};

function installInMemoryStorage() {
  const store = new Map<string, string>();
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    value: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
      clear: () => store.clear(),
    },
  });
}

describe("record-presentation-preferences — SCRIPE-820 4-Tier Resolver & Amendment A", () => {
  beforeEach(() => {
    installInMemoryStorage();
    clearScopedRecordPreferences("tenant-a", "alice");
    clearScopedRecordPreferences("tenant-b", "alice");
    clearScopedRecordPreferences("tenant-a", "bob");
  });

  it("enforces exact 4-tier Amendment A precedence: Registry > Global > Domain > Adaptive", () => {
    // Tier 3 (Domain default) when global is adaptive & registry is inherit
    let prefs = createDefaultRecordDisplayPreferences();
    const tier3 = resolveRecordViewPresentation({
      capability: USERS_CAPABILITY,
      preferences: prefs,
      containerWidth: 1440,
    });
    expect(tier3.mode).toBe("side_sheet");
    expect(tier3.source).toBe("domain_default");
    expect(tier3.didFallback).toBe(false);
    expect(tier3.didMutatePreference).toBe(false);

    // Tier 2 (Global personal preference) overrides Domain default
    prefs = updateGlobalRecordPreferences(prefs, { viewMode: "split_view", editMode: "dialog" });
    const tier2View = resolveRecordViewPresentation({
      capability: USERS_CAPABILITY,
      preferences: prefs,
      containerWidth: 1440,
    });
    const tier2Edit = resolveRecordEditPresentation({
      capability: USERS_CAPABILITY,
      preferences: prefs,
      containerWidth: 1440,
    });
    expect(tier2View.mode).toBe("split_view");
    expect(tier2View.source).toBe("global_preference");
    expect(tier2Edit.mode).toBe("dialog");
    expect(tier2Edit.source).toBe("global_preference");

    // Tier 1 (Registry override) overrides Global preference independently for view & edit
    prefs = updateRegistryRecordOverride(prefs, "identity.customer-accounts", {
      viewMode: "expanded_row",
      editMode: "full_page",
    });
    const tier1View = resolveRecordViewPresentation({
      capability: USERS_CAPABILITY,
      preferences: prefs,
      containerWidth: 1440,
    });
    const tier1Edit = resolveRecordEditPresentation({
      capability: USERS_CAPABILITY,
      preferences: prefs,
      containerWidth: 1440,
    });
    expect(tier1View.mode).toBe("expanded_row");
    expect(tier1View.source).toBe("registry_override");
    expect(tier1Edit.mode).toBe("full_page");
    expect(tier1Edit.source).toBe("registry_override");
  });

  it("performs non-writing narrow fallback on split_view and expanded_row and restores on desktop width", () => {
    const prefs = updateRegistryRecordOverride(
      createDefaultRecordDisplayPreferences(),
      "identity.customer-accounts",
      { viewMode: "split_view" },
    );
    writeScopedRecordPreferences("tenant-a", "alice", prefs);

    // Narrow tablet/mobile container (< 940px) falls back to side_sheet WITHOUT mutating stored split_view
    const narrow = resolveRecordViewPresentation({
      capability: USERS_CAPABILITY,
      preferences: prefs,
      containerWidth: 768,
    });
    expect(narrow.mode).toBe("side_sheet");
    expect(narrow.requestedMode).toBe("split_view");
    expect(narrow.didFallback).toBe(true);
    expect(narrow.fallbackReason).toBe("narrow_container_split");
    expect(narrow.didMutatePreference).toBe(false);

    // Persisted preference stays split_view and is honored immediately when desktop width returns
    const storedAfterFallback = readScopedRecordPreferences("tenant-a", "alice");
    expect(storedAfterFallback.registries["identity.customer-accounts"]?.viewMode).toBe(
      "split_view",
    );

    const desktopRestored = resolveRecordViewPresentation({
      capability: USERS_CAPABILITY,
      preferences: storedAfterFallback,
      containerWidth: 1440,
    });
    expect(desktopRestored.mode).toBe("split_view");
    expect(desktopRestored.didFallback).toBe(false);
  });

  it("clamps unsupported modes to entity capability allowlist, preserves canonical deep links, and bounds overlay depth", () => {
    const prefs = updateGlobalRecordPreferences(createDefaultRecordDisplayPreferences(), {
      viewMode: "split_view",
      editMode: "dialog",
    });

    // Invoices allow ONLY full_page/side_sheet for view and full_page for edit
    const clampedView = resolveRecordViewPresentation({
      capability: INVOICES_CAPABILITY,
      preferences: prefs,
      containerWidth: 1440,
    });
    expect(clampedView.mode).toBe("full_page");
    expect(clampedView.didFallback).toBe(true);
    expect(clampedView.fallbackReason).toBe("unsupported_mode_clamped");

    const clampedEdit = resolveRecordEditPresentation({
      capability: INVOICES_CAPABILITY,
      preferences: prefs,
      containerWidth: 1440,
    });
    expect(clampedEdit.mode).toBe("full_page");
    expect(clampedEdit.didFallback).toBe(true);

    // Canonical deep link ALWAYS opens full_page without mutating prefs
    const deepLink = resolveRecordViewPresentation({
      capability: USERS_CAPABILITY,
      preferences: prefs,
      containerWidth: 1440,
      isCanonicalDeepLink: true,
    });
    expect(deepLink.mode).toBe("full_page");
    expect(deepLink.source).toBe("canonical_deep_link");

    // Overlay depth >= 2 escalates safely to full_page
    const nested = resolveRecordViewPresentation({
      capability: USERS_CAPABILITY,
      preferences: createDefaultRecordDisplayPreferences(),
      containerWidth: 1440,
      overlayDepth: 2,
    });
    expect(nested.mode).toBe("full_page");
    expect(nested.fallbackReason).toBe("overlay_depth_limit");
  });

  it("isolates preferences by (tenantId + actorId), resets registry override without mutating global or siblings, and performs 0 mount writes", async () => {
    const onPersist = vi.fn();

    const { result, rerender } = renderHook(
      ({ tenantId, actorId, width, isImpersonating }) =>
        useRecordPresentationPreference({
          tenantId,
          actorId,
          capability: USERS_CAPABILITY,
          containerWidth: width,
          onPersist,
          isImpersonating,
        }),
      {
        initialProps: {
          tenantId: "tenant-a",
          actorId: "alice",
          width: 1440,
          isImpersonating: false,
        },
      },
    );

    // ZERO writes on mount / hydration
    expect(onPersist).not.toHaveBeenCalled();

    // Set Global = full_page, then override identity.customer-accounts = split_view, plus sibling finance.invoices = side_sheet
    await act(async () => {
      await result.current.applyGlobalPreferences({ viewMode: "full_page", editMode: "dialog" });
    });
    await act(async () => {
      await result.current.applyRegistryOverride({ viewMode: "split_view" });
    });

    const withSibling = updateRegistryRecordOverride(
      readScopedRecordPreferences("tenant-a", "alice"),
      "finance.invoices",
      { viewMode: "side_sheet" },
    );
    writeScopedRecordPreferences("tenant-a", "alice", withSibling);

    // Resetting identity.customer-accounts clears ONLY identity.customer-accounts; global & sibling remain untouched
    const afterReset = resetRegistryOverride(withSibling, "identity.customer-accounts");
    expect(afterReset.global.viewMode).toBe("full_page");
    expect(afterReset.registries["identity.customer-accounts"]).toBeUndefined();
    expect(afterReset.registries["finance.invoices"]?.viewMode).toBe("side_sheet");

    // Switching tenant isolates state cleanly (zero cross-tenant leakage)
    rerender({ tenantId: "tenant-b", actorId: "alice", width: 1440, isImpersonating: false });
    expect(result.current.preferences.global.viewMode).toBe("adaptive");
    expect(result.current.registryOverride.viewMode).toBe("inherit");

    // Impersonation blocks preference writes completely
    onPersist.mockClear();
    rerender({ tenantId: "tenant-a", actorId: "bob", width: 1440, isImpersonating: true });
    let persisted = true;
    await act(async () => {
      persisted = await result.current.applyGlobalPreferences({ viewMode: "dialog" });
    });
    expect(persisted).toBe(false);
    expect(onPersist).not.toHaveBeenCalled();
  });

  it("enforces Binding Amendment A: strips presentation-mode items and unauthorized actions from record menus", () => {
    expect(isProhibitedPresentationModeAction("Open in Side Sheet")).toBe(true);
    expect(isProhibitedPresentationModeAction("Open in Full Page")).toBe(true);
    expect(isProhibitedPresentationModeAction("Split View")).toBe(true);
    expect(isProhibitedPresentationModeAction("Expanded Row")).toBe(true);
    expect(isProhibitedPresentationModeAction("Open in Dialog")).toBe(true);
    expect(isProhibitedPresentationModeAction("Dialog", "dialog")).toBe(true);
    expect(isProhibitedPresentationModeAction("View details")).toBe(false);
    expect(isProhibitedPresentationModeAction("Edit")).toBe(false);

    const rawActions: RecordActionDescriptor<{ id: string }>[] = [
      { id: "view", label: "View details", kind: "view-details", onExecute: vi.fn() },
      { id: "view-dup", label: "View details", kind: "view-details", onExecute: vi.fn() },
      { id: "open-sheet", label: "Open in Side Sheet", kind: "utility", onExecute: vi.fn() },
      { id: "open-page", label: "Open in Full Page", kind: "utility", onExecute: vi.fn() },
      { id: "dialog", label: "Dialog", kind: "utility", onExecute: vi.fn() },
      { id: "edit", label: "Edit", kind: "edit", onExecute: vi.fn() },
      { id: "approve", label: "Approve", kind: "workflow", authorized: true, onExecute: vi.fn() },
      { id: "delete", label: "Delete", kind: "destructive", authorized: false, onExecute: vi.fn() },
    ];

    const clean = sanitizeAmendmentAActions(rawActions);
    expect(clean.map((a) => a.id)).toEqual(["view", "edit", "approve"]);

    // Width-safe fallback: ["split_view","dialog"] at 768px falls back to "dialog" (never returns split_view again)
    const splitDialogCap: RecordExperienceCapability = {
      registryKey: "custom.splitDialog",
      allowedViewModes: ["split_view", "dialog"],
      allowedEditModes: ["dialog"],
      domainDefaultView: "split_view",
      domainDefaultEdit: "dialog",
      minSplitWidth: 940,
    };
    const narrowSplitFallback = resolveRecordViewPresentation({
      capability: splitDialogCap,
      preferences: createDefaultRecordDisplayPreferences(),
      containerWidth: 768,
    });
    expect(narrowSplitFallback.mode).toBe("dialog");
    expect(narrowSplitFallback.requestedMode).toBe("split_view");
    expect(narrowSplitFallback.didFallback).toBe(true);

    // Width-safe fallback: ["expanded_row","dialog"] at 500px falls back to "dialog"
    const expandedDialogCap: RecordExperienceCapability = {
      registryKey: "custom.expandedDialog",
      allowedViewModes: ["expanded_row", "dialog"],
      allowedEditModes: ["dialog"],
      domainDefaultView: "expanded_row",
      domainDefaultEdit: "dialog",
      minExpandedRowWidth: 640,
    };
    const narrowExpandedFallback = resolveRecordViewPresentation({
      capability: expandedDialogCap,
      preferences: createDefaultRecordDisplayPreferences(),
      containerWidth: 500,
    });
    expect(narrowExpandedFallback.mode).toBe("dialog");
    expect(narrowExpandedFallback.requestedMode).toBe("expanded_row");
    expect(narrowExpandedFallback.didFallback).toBe(true);
  });
});
