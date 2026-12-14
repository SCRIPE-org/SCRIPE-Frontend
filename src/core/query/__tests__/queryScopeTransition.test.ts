import { describe, expect, it } from "vitest";
import { INITIAL_SCOPE_TRACKER, computeNextScopeTracker } from "../queryScopeTransition";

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
});
