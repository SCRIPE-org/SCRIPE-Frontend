import { describe, expect, it } from "vitest";
import {
  INITIAL_SCOPE_TRACKER,
  computeNextScopeTracker,
  hasScopeTrackerChanged,
} from "../queryScopeTransition";

describe("queryScopeTransition — cross-scope isolation & edge transitions", () => {
  it("prevents tenant-A cache leak when switching to tenant-B disabled then enabled", () => {
    const tenantAData = ["tenant-a-secret"];
    const step1 = computeNextScopeTracker(INITIAL_SCOPE_TRACKER, {
      isContextReady: true,
      enabled: true,
      scopeKey: "tenant-a",
      status: "success",
      data: tenantAData,
      error: null,
      isPlaceholderData: false,
      dataUpdatedAt: 1000,
      errorUpdatedAt: undefined,
    });
    expect(step1.switching).toBe(false);
    expect(step1.nextTracker.settledScopeKey).toBe("tenant-a");

    // Disabled tenant-B must NOT mark `sawUnsettledInActiveScope: true`.
    const step2 = computeNextScopeTracker(step1.nextTracker, {
      isContextReady: true,
      enabled: false,
      scopeKey: "tenant-b",
      status: "success",
      data: tenantAData,
      error: null,
      isPlaceholderData: false,
      dataUpdatedAt: 1000,
      errorUpdatedAt: undefined,
    });
    expect(step2.switching).toBe(false);
    expect(step2.nextTracker.sawUnsettledInActiveScope).toBe(false);

    // Later enabling tenant-B while stale tenant-A ref/timestamp remains must fence as scope-switch.
    const step3 = computeNextScopeTracker(step2.nextTracker, {
      isContextReady: true,
      enabled: true,
      scopeKey: "tenant-b",
      status: "success",
      data: tenantAData,
      error: null,
      isPlaceholderData: false,
      dataUpdatedAt: 1000,
      errorUpdatedAt: undefined,
    });
    expect(step3.switching).toBe(true);
    expect(step3.dataScopeKey).toBe("tenant-a");
  });

  it("blocks same-reference cross-scope leaks even when dataUpdatedAt and errorUpdatedAt are omitted", () => {
    const sharedDataRef = ["shared-ref"];
    const settledDataStep = computeNextScopeTracker(INITIAL_SCOPE_TRACKER, {
      isContextReady: true,
      enabled: true,
      scopeKey: "tenant-a",
      status: "success",
      data: sharedDataRef,
      error: null,
      isPlaceholderData: false,
      dataUpdatedAt: undefined,
      errorUpdatedAt: undefined,
    });

    const switchDataStep = computeNextScopeTracker(settledDataStep.nextTracker, {
      isContextReady: true,
      enabled: true,
      scopeKey: "tenant-b",
      status: "success",
      data: sharedDataRef,
      error: null,
      isPlaceholderData: false,
      dataUpdatedAt: undefined,
      errorUpdatedAt: undefined,
    });
    expect(switchDataStep.switching).toBe(true);
    expect(switchDataStep.dataScopeKey).toBe("tenant-a");

    const sharedErrRef = new Error("tenant-a-403");
    const settledErrStep = computeNextScopeTracker(INITIAL_SCOPE_TRACKER, {
      isContextReady: true,
      enabled: true,
      scopeKey: "tenant-a",
      status: "error",
      data: undefined,
      error: sharedErrRef,
      isPlaceholderData: false,
      dataUpdatedAt: undefined,
      errorUpdatedAt: undefined,
    });

    const switchErrStep = computeNextScopeTracker(settledErrStep.nextTracker, {
      isContextReady: true,
      enabled: true,
      scopeKey: "tenant-b",
      status: "error",
      data: undefined,
      error: sharedErrRef,
      isPlaceholderData: false,
      dataUpdatedAt: undefined,
      errorUpdatedAt: undefined,
    });
    expect(switchErrStep.switching).toBe(true);
    expect(switchErrStep.dataScopeKey).toBe("tenant-a");
  });

  it("captures updated settled snapshots without triggering render-phase changes and preserves foreign explicit owners across omitted dataScopeKey renders", () => {
    const a1 = ["tenant-a-v1"];
    const step1 = computeNextScopeTracker(INITIAL_SCOPE_TRACKER, {
      isContextReady: true,
      enabled: true,
      scopeKey: "tenant-a",
      status: "success",
      data: a1,
      error: null,
      isPlaceholderData: false,
      dataUpdatedAt: undefined,
      errorUpdatedAt: undefined,
    });
    let tracker = step1.nextTracker;

    // Same-scope settled payload update stores the new reference while keeping primitive tracker
    // change detection false (so deeply nested or fresh inline objects cannot cause render loops).
    const a2 = ["tenant-a-v2"];
    const step2 = computeNextScopeTracker(tracker, {
      isContextReady: true,
      enabled: true,
      scopeKey: "tenant-a",
      status: "success",
      data: a2,
      error: null,
      isPlaceholderData: false,
      dataUpdatedAt: undefined,
      errorUpdatedAt: undefined,
    });
    expect(hasScopeTrackerChanged(tracker, step2.nextTracker)).toBe(false);
    tracker = step2.nextTracker;
    expect(tracker.settledData).toBe(a2);

    const step3 = computeNextScopeTracker(tracker, {
      isContextReady: true,
      enabled: true,
      scopeKey: "tenant-b",
      status: "success",
      data: a2,
      error: null,
      isPlaceholderData: false,
      dataUpdatedAt: undefined,
      errorUpdatedAt: undefined,
    });
    expect(step3.switching).toBe(true);
    expect(step3.dataScopeKey).toBe("tenant-a");

    // Known foreign explicit owner (`dataScopeKey: "tenant-a"` or `null` under `scopeKey: "tenant-b"`)
    // must NOT be promoted into `"tenant-b"` even when subsequent renders omit `dataScopeKey`.
    const foreignRows = ["tenant-a-rows"];
    const foreignMount = computeNextScopeTracker(INITIAL_SCOPE_TRACKER, {
      isContextReady: true,
      enabled: true,
      scopeKey: "tenant-b",
      status: "success",
      data: foreignRows,
      error: null,
      isPlaceholderData: false,
      dataUpdatedAt: 1000,
      errorUpdatedAt: undefined,
      explicitDataScopeKey: "tenant-a",
    });
    expect(foreignMount.switching).toBe(true);
    expect(foreignMount.dataScopeKey).toBe("tenant-a");
    expect(foreignMount.nextTracker.settledScopeKey).toBe("tenant-a");

    const omittedFollowup = computeNextScopeTracker(foreignMount.nextTracker, {
      isContextReady: true,
      enabled: true,
      scopeKey: "tenant-b",
      status: "success",
      data: foreignRows,
      error: null,
      isPlaceholderData: false,
      dataUpdatedAt: 1000,
      errorUpdatedAt: undefined,
      explicitDataScopeKey: undefined,
    });
    expect(omittedFollowup.switching).toBe(true);
    expect(omittedFollowup.dataScopeKey).toBe("tenant-a");

    // Reappearing stale A snapshot after a pending step in B must still stay fenced.
    const stepBPending = computeNextScopeTracker(step1.nextTracker, {
      isContextReady: true,
      enabled: true,
      scopeKey: "tenant-b",
      status: "pending",
      data: undefined,
      error: null,
      isPlaceholderData: false,
      dataUpdatedAt: undefined,
      errorUpdatedAt: undefined,
    });
    const staleReappear = computeNextScopeTracker(stepBPending.nextTracker, {
      isContextReady: true,
      enabled: true,
      scopeKey: "tenant-b",
      status: "success",
      data: a1,
      error: null,
      isPlaceholderData: false,
      dataUpdatedAt: undefined,
      errorUpdatedAt: undefined,
    });
    expect(staleReappear.switching).toBe(true);
    expect(staleReappear.dataScopeKey).toBe("tenant-a");
  });

  it("resets sawUnsettledInActiveScope when active scope changes so scope-B pending never unblocks A->C cache", () => {
    const tenantAData = ["tenant-a-secret"];
    const stepA = computeNextScopeTracker(INITIAL_SCOPE_TRACKER, {
      isContextReady: true,
      enabled: true,
      scopeKey: "tenant-a",
      status: "success",
      data: tenantAData,
      error: null,
      isPlaceholderData: false,
      dataUpdatedAt: 1000,
      errorUpdatedAt: undefined,
    });

    const stepBPending = computeNextScopeTracker(stepA.nextTracker, {
      isContextReady: true,
      enabled: true,
      scopeKey: "tenant-b",
      status: "pending",
      data: undefined,
      error: null,
      isPlaceholderData: false,
      dataUpdatedAt: undefined,
      errorUpdatedAt: undefined,
    });
    expect(stepBPending.nextTracker.sawUnsettledInActiveScope).toBe(true);

    const stepC1 = computeNextScopeTracker(stepBPending.nextTracker, {
      isContextReady: true,
      enabled: true,
      scopeKey: "tenant-c",
      status: "success",
      data: tenantAData,
      error: null,
      isPlaceholderData: false,
      dataUpdatedAt: 1000,
      errorUpdatedAt: undefined,
    });
    expect(stepC1.switching).toBe(true);
    expect(stepC1.dataScopeKey).toBe("tenant-a");
    expect(stepC1.nextTracker.sawUnsettledInActiveScope).toBe(false);

    const stepC2 = computeNextScopeTracker(stepC1.nextTracker, {
      isContextReady: true,
      enabled: true,
      scopeKey: "tenant-c",
      status: "success",
      data: tenantAData,
      error: null,
      isPlaceholderData: false,
      dataUpdatedAt: 1000,
      errorUpdatedAt: undefined,
    });
    expect(stepC2.switching).toBe(true);
    expect(stepC2.dataScopeKey).toBe("tenant-a");
  });

  it("preserves prior settled ownership across isContextReady false-to-true cycles", () => {
    const tenantAData = ["tenant-a-secret"];
    const settledA = computeNextScopeTracker(INITIAL_SCOPE_TRACKER, {
      isContextReady: true,
      enabled: true,
      scopeKey: "tenant-a",
      status: "success",
      data: tenantAData,
      error: null,
      isPlaceholderData: false,
      dataUpdatedAt: 1000,
      errorUpdatedAt: undefined,
    });

    const contextLost = computeNextScopeTracker(settledA.nextTracker, {
      isContextReady: false,
      enabled: true,
      scopeKey: "tenant-a",
      status: "success",
      data: tenantAData,
      error: null,
      isPlaceholderData: false,
      dataUpdatedAt: 1000,
      errorUpdatedAt: undefined,
    });
    expect(contextLost.switching).toBe(false);

    // Resuming under tenant-b with surviving tenant-a ref/timestamp must be rejected.
    const resumedTenantB = computeNextScopeTracker(contextLost.nextTracker, {
      isContextReady: true,
      enabled: true,
      scopeKey: "tenant-b",
      status: "success",
      data: tenantAData,
      error: null,
      isPlaceholderData: false,
      dataUpdatedAt: 1000,
      errorUpdatedAt: undefined,
    });
    expect(resumedTenantB.switching).toBe(true);
    expect(resumedTenantB.dataScopeKey).toBe("tenant-a");

    // Returning to tenant-a with its own valid cached payload/timestamp must still be allowed.
    const returnedTenantA = computeNextScopeTracker(resumedTenantB.nextTracker, {
      isContextReady: true,
      enabled: true,
      scopeKey: "tenant-a",
      status: "success",
      data: tenantAData,
      error: null,
      isPlaceholderData: false,
      dataUpdatedAt: 1000,
      errorUpdatedAt: undefined,
    });
    expect(returnedTenantA.switching).toBe(false);
    expect(returnedTenantA.dataScopeKey).toBe("tenant-a");
  });

  it("preserves foreign owner provenance across disabled and placeholder transitions when dataScopeKey is later omitted", () => {
    const tenantAData = ["tenant-a-secret"];

    const whileDisabled = computeNextScopeTracker(INITIAL_SCOPE_TRACKER, {
      isContextReady: true,
      enabled: false,
      scopeKey: "tenant-b",
      status: "success",
      data: tenantAData,
      error: null,
      isPlaceholderData: false,
      dataUpdatedAt: 1000,
      errorUpdatedAt: undefined,
      explicitDataScopeKey: "tenant-a",
    });
    expect(whileDisabled.switching).toBe(false);
    expect(whileDisabled.dataScopeKey).toBeUndefined();

    const enabledOmittingOwner = computeNextScopeTracker(whileDisabled.nextTracker, {
      isContextReady: true,
      enabled: true,
      scopeKey: "tenant-b",
      status: "success",
      data: tenantAData,
      error: null,
      isPlaceholderData: false,
      dataUpdatedAt: 1000,
      errorUpdatedAt: undefined,
      isQueryKeyScopeBound: true,
    });
    expect(enabledOmittingOwner.switching).toBe(true);
    expect(enabledOmittingOwner.dataScopeKey).toBe("tenant-a");

    const foreignPlaceholder = computeNextScopeTracker(INITIAL_SCOPE_TRACKER, {
      isContextReady: true,
      enabled: true,
      scopeKey: "tenant-b",
      status: "pending",
      data: tenantAData,
      error: null,
      isPlaceholderData: true,
      dataUpdatedAt: 1000,
      errorUpdatedAt: undefined,
      isQueryKeyScopeBound: true,
      explicitDataScopeKey: "tenant-a",
    });
    expect(foreignPlaceholder.switching).toBe(true);
    expect(foreignPlaceholder.dataScopeKey).toBe("tenant-a");

    const laterOmittingOwner = computeNextScopeTracker(foreignPlaceholder.nextTracker, {
      isContextReady: true,
      enabled: true,
      scopeKey: "tenant-b",
      status: "success",
      data: tenantAData,
      error: null,
      isPlaceholderData: false,
      dataUpdatedAt: 1000,
      errorUpdatedAt: undefined,
      isQueryKeyScopeBound: true,
    });
    expect(laterOmittingOwner.switching).toBe(true);
    expect(laterOmittingOwner.dataScopeKey).toBe("tenant-a");
  });

  it("retains foreign payload and error provenance on scope-bound keys until fresh outcome replaces them", () => {
    const tenantAData = ["tenant-a-row"];
    const tenantAErr = new Error("tenant-a-forbidden");

    const foreignData = computeNextScopeTracker(INITIAL_SCOPE_TRACKER, {
      isContextReady: true,
      enabled: true,
      scopeKey: "tenant-b",
      status: "success",
      data: tenantAData,
      error: null,
      isPlaceholderData: false,
      dataUpdatedAt: 1000,
      errorUpdatedAt: undefined,
      isQueryKeyScopeBound: true,
      explicitDataScopeKey: "tenant-a",
    });
    expect(foreignData.switching).toBe(true);

    const omittedData = computeNextScopeTracker(foreignData.nextTracker, {
      isContextReady: true,
      enabled: true,
      scopeKey: "tenant-b",
      status: "success",
      data: tenantAData,
      error: null,
      isPlaceholderData: false,
      dataUpdatedAt: 1000,
      errorUpdatedAt: undefined,
      isQueryKeyScopeBound: true,
    });
    expect(omittedData.switching).toBe(true);
    expect(omittedData.dataScopeKey).toBe("tenant-a");

    const freshTenantB = computeNextScopeTracker(omittedData.nextTracker, {
      isContextReady: true,
      enabled: true,
      scopeKey: "tenant-b",
      status: "success",
      data: ["tenant-b-row"],
      error: null,
      isPlaceholderData: false,
      dataUpdatedAt: 2000,
      errorUpdatedAt: undefined,
      isQueryKeyScopeBound: true,
    });
    expect(freshTenantB.switching).toBe(false);
    expect(freshTenantB.dataScopeKey).toBe("tenant-b");

    const foreignErr = computeNextScopeTracker(INITIAL_SCOPE_TRACKER, {
      isContextReady: true,
      enabled: true,
      scopeKey: "tenant-b",
      status: "error",
      data: undefined,
      error: tenantAErr,
      isPlaceholderData: false,
      dataUpdatedAt: undefined,
      errorUpdatedAt: 1500,
      isQueryKeyScopeBound: true,
      explicitDataScopeKey: "tenant-a",
    });
    const omittedErr = computeNextScopeTracker(foreignErr.nextTracker, {
      isContextReady: true,
      enabled: true,
      scopeKey: "tenant-b",
      status: "error",
      data: undefined,
      error: tenantAErr,
      isPlaceholderData: false,
      dataUpdatedAt: undefined,
      errorUpdatedAt: 1500,
      isQueryKeyScopeBound: true,
    });
    expect(omittedErr.switching).toBe(true);
    expect(omittedErr.dataScopeKey).toBe("tenant-a");
  });

  it("fences unverified placeholder data prior to settling in the active scope", () => {
    const initialPlaceholder = computeNextScopeTracker(INITIAL_SCOPE_TRACKER, {
      isContextReady: true,
      enabled: true,
      scopeKey: "tenant-b",
      status: "pending",
      data: ["unverified-placeholder"],
      error: null,
      isPlaceholderData: true,
      dataUpdatedAt: 1000,
      errorUpdatedAt: undefined,
      isQueryKeyScopeBound: true,
    });
    expect(initialPlaceholder.switching).toBe(true);
    expect(initialPlaceholder.dataScopeKey).toBeUndefined();

    // Disabled unverified placeholder must stay idle-disabled rather than flagging scope-switch.
    const disabledPlaceholder = computeNextScopeTracker(INITIAL_SCOPE_TRACKER, {
      isContextReady: true,
      enabled: false,
      scopeKey: "tenant-b",
      status: "pending",
      data: ["unverified-placeholder"],
      error: null,
      isPlaceholderData: true,
      dataUpdatedAt: 1000,
      errorUpdatedAt: undefined,
      isQueryKeyScopeBound: true,
    });
    expect(disabledPlaceholder.switching).toBe(false);
    expect(disabledPlaceholder.dataScopeKey).toBeUndefined();
  });

  it("does not let a prior destination settlement vouch for foreign or post-reset placeholders", () => {
    const tenantBData = ["tenant-b-page-1"];
    const tenantAData = ["tenant-a-leaked"];

    const settledB = computeNextScopeTracker(INITIAL_SCOPE_TRACKER, {
      isContextReady: true,
      enabled: true,
      scopeKey: "tenant-b",
      status: "success",
      data: tenantBData,
      error: null,
      isPlaceholderData: false,
      dataUpdatedAt: 1000,
      errorUpdatedAt: undefined,
      isQueryKeyScopeBound: true,
    });
    expect(settledB.switching).toBe(false);

    // Same-scope pagination reusing the settled reference stays non-switching.
    const sameScopePagination = computeNextScopeTracker(settledB.nextTracker, {
      isContextReady: true,
      enabled: true,
      scopeKey: "tenant-b",
      status: "success",
      data: tenantBData,
      error: null,
      isPlaceholderData: true,
      dataUpdatedAt: undefined,
      errorUpdatedAt: undefined,
      isQueryKeyScopeBound: true,
    });
    expect(sameScopePagination.switching).toBe(false);
    expect(sameScopePagination.dataScopeKey).toBe("tenant-b");

    // Resetting readiness and returning with an unowned foreign placeholder must fence behind switch.
    const contextLost = computeNextScopeTracker(settledB.nextTracker, {
      isContextReady: false,
      enabled: true,
      scopeKey: "tenant-b",
      status: "success",
      data: tenantAData,
      error: null,
      isPlaceholderData: false,
      dataUpdatedAt: 1500,
      errorUpdatedAt: undefined,
    });
    const postResetForeignPlaceholder = computeNextScopeTracker(contextLost.nextTracker, {
      isContextReady: true,
      enabled: true,
      scopeKey: "tenant-b",
      status: "success",
      data: tenantAData,
      error: null,
      isPlaceholderData: true,
      dataUpdatedAt: undefined,
      errorUpdatedAt: undefined,
      isQueryKeyScopeBound: true,
    });
    expect(postResetForeignPlaceholder.switching).toBe(true);
    expect(postResetForeignPlaceholder.dataScopeKey).toBeUndefined();
  });
});
