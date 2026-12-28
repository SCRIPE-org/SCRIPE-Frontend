import { act, renderHook } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { usePlanPreview } from "./usePlanPreview";
import type { DowngradeImpactReport } from "../../../../domain/types/SubscriptionTypes";

function deferred<T>() {
  let resolve!: (result: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { resolve, promise };
}
function setup() {
  const price = deferred<number>();
  const impact = deferred<DowngradeImpactReport>();
  const vm = {
    subscription: { editionId: "current", currency: "EGP" },
    previewPrice: vi.fn(async (id: string) => (id === "slow" ? price.promise : 210)),
    getDowngradeImpact: vi.fn(async (id: string) =>
      id === "slow" ? impact.promise : { hasOverflow: false, overflows: [] },
    ),
  };
  const { result } = renderHook(() => usePlanPreview(vm));
  let pending!: Promise<void[]>;
  act(() => {
    pending = Promise.all([
      result.current.fetchPrice("slow", "Monthly"),
      result.current.fetchImpact("slow"),
    ]);
  });
  async function finish() {
    await act(async () => {
      price.resolve(100);
      impact.resolve({ hasOverflow: true, overflows: [] });
      await pending;
    });
  }
  return { result, vm, finish };
}
it("keeps the latest price and impact when a slower selection finishes last", async () => {
  const { result, vm, finish } = setup();
  await act(async () => {
    await Promise.all([
      result.current.fetchPrice("fast", "Yearly"),
      result.current.fetchImpact("fast"),
    ]);
  });
  await finish();
  expect(vm.previewPrice).toHaveBeenLastCalledWith("fast", "EGP", "Yearly");
  expect(result.current.previewAmount).toBe(210);
  expect(result.current.impactReport?.hasOverflow).toBe(false);
});
it("ignores late quotes after closing the dialog", async () => {
  const { result, finish } = setup();
  act(() => result.current.resetPreview());
  await finish();
  expect(result.current).toMatchObject({
    previewAmount: null,
    impactReport: null,
    isLoadingImpact: false,
    isLoadingPrice: false,
  });
});
