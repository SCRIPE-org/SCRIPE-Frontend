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

  it("updates settled references on same-scope outcomes without timestamps while staying stable on equivalent inline clones", () => {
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

    // Fresh inline structurally equivalent clone must NOT signal a tracker change (prevents render loops).
    const a1Clone = ["tenant-a-v1"];
    const step1Clone = computeNextScopeTracker(tracker, {
      isContextReady: true,
      enabled: true,
      scopeKey: "tenant-a",
      status: "success",
      data: a1Clone,
      error: null,
      isPlaceholderData: false,
      dataUpdatedAt: undefined,
      errorUpdatedAt: undefined,
    });
    expect(hasScopeTrackerChanged(tracker, step1Clone.nextTracker)).toBe(false);

    // Distinct same-scope payload WITHOUT timestamp MUST update tracker so A2 cannot leak into tenant-b.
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
    expect(hasScopeTrackerChanged(tracker, step2.nextTracker)).toBe(true);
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

    // Distinct same-scope errors WITHOUT timestamp must likewise update settledError.
    const err1 = new Error("tenant-a-err-1");
    const err2 = new Error("tenant-a-err-2");
    const errStep1 = computeNextScopeTracker(INITIAL_SCOPE_TRACKER, {
      isContextReady: true,
      enabled: true,
      scopeKey: "tenant-a",
      status: "error",
      data: undefined,
      error: err1,
      isPlaceholderData: false,
      dataUpdatedAt: undefined,
      errorUpdatedAt: undefined,
    });
    expect(
      hasScopeTrackerChanged(
        errStep1.nextTracker,
        computeNextScopeTracker(errStep1.nextTracker, {
          isContextReady: true,
          enabled: true,
          scopeKey: "tenant-a",
          status: "error",
          data: undefined,
          error: new Error("tenant-a-err-1"),
          isPlaceholderData: false,
          dataUpdatedAt: undefined,
          errorUpdatedAt: undefined,
        }).nextTracker,
      ),
    ).toBe(false);

    const errStep2 = computeNextScopeTracker(errStep1.nextTracker, {
      isContextReady: true,
      enabled: true,
      scopeKey: "tenant-a",
      status: "error",
      data: undefined,
      error: err2,
      isPlaceholderData: false,
      dataUpdatedAt: undefined,
      errorUpdatedAt: undefined,
    });
    expect(hasScopeTrackerChanged(errStep1.nextTracker, errStep2.nextTracker)).toBe(true);

    const errSwitchB = computeNextScopeTracker(errStep2.nextTracker, {
      isContextReady: true,
      enabled: true,
      scopeKey: "tenant-b",
      status: "error",
      data: undefined,
      error: err2,
      isPlaceholderData: false,
      dataUpdatedAt: undefined,
      errorUpdatedAt: undefined,
    });
    expect(errSwitchB.switching).toBe(true);
    expect(errSwitchB.dataScopeKey).toBe("tenant-a");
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
});
