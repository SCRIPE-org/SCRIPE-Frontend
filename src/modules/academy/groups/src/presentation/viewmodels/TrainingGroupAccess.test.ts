import { act, renderHook } from "@testing-library/react";
import { beforeEach, it, expect, vi } from "vitest";
import { useTrainingGroupDetailViewModel } from "./useTrainingGroupDetailViewModel";
const ctx = vi.hoisted(() => ({
  scope: ["tenant", "user"],
  denied: new Set<string>(),
  error: vi.fn(),
  success: vi.fn(),
  getGroupById: vi.fn(),
  getRoster: vi.fn(),
  getGroups: vi.fn(),
  getEnrollments: vi.fn(),
  getAvailableCoaches: vi.fn(),
  assignAthlete: vi.fn(),
  transferAthlete: vi.fn(),
  removeCoach: vi.fn(),
}));
vi.mock("@modules/academy/di", () => ({
  useAcademyServiceLocator: () => ({ groupsRepository: ctx, enrollmentsRepository: ctx }),
}));
vi.mock("@modules/academy/shared", () => ({
  useAcademyScope: () => ctx.scope,
  ACADEMY_PERMISSIONS: {
    ACADEMY_GROUPS_VIEW: "view",
    ACADEMY_GROUPS_UPDATE: "manage",
    ACADEMY_ENROLLMENTS_TRANSFER: "transfer",
    ACADEMY_ENROLLMENTS_OVERRIDE: "override",
    ACADEMY_ENROLLMENTS_VIEW: "enrollments",
  },
}));
vi.mock("@core/hooks/use-permission", () => ({
  usePermission: (permission: string) => !ctx.denied.has(permission),
}));
vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ language: "en", t: (key: string) => key }),
}));
vi.mock("@core/hooks/use-enhanced-toast", () => ({ useEnhancedToast: () => ctx }));
beforeEach(() => {
  vi.resetAllMocks();
  ctx.denied.clear();
  ctx.scope = ["tenant", "user"];
  ctx.getGroupById.mockImplementation(async (id: string) => ({ id, coaches: [] }));
  ctx.getRoster.mockImplementation(async (id: string) => [
    { membershipId: id, enrollmentId: "used", status: "Active" },
  ]);
  ctx.getEnrollments.mockResolvedValue([{ id: "used" }, { id: "eligible" }]);
});
const setup = () => renderHook(() => useTrainingGroupDetailViewModel());
it("keeps the latest group and roster when responses arrive out of order", async () => {
  const { result } = setup();
  let resolve!: (data: unknown) => void;
  ctx.getGroupById.mockReturnValueOnce(
    new Promise((done) => {
      resolve = done;
    }),
  );
  await act(async () => {
    const old = result.current.loadGroupDetails("old");
    await result.current.loadGroupDetails("new");
    resolve({ id: "old", coaches: [] });
    await old;
  });
  expect(result.current.group?.id).toBe("new");
  expect(result.current.roster[0].membershipId).toBe("new");
});
it.each([
  ["other", "user"],
  ["tenant", "other"],
])("drops private data after switching to %s / %s", async (tenant, user) => {
  const { result, rerender } = setup();
  await act(() => result.current.loadGroupDetails("one"));
  const remove = result.current.removeCoach;
  ctx.scope = [tenant, user];
  rerender();
  expect(result.current.group).toBeNull();
  expect(result.current.roster).toEqual([]);
  await expect(remove("one", "coach")).rejects.toMatchObject({ name: "AbortError" });
  expect(ctx.removeCoach).not.toHaveBeenCalled();
});
it("does not fetch enrollment records without enrollment read access", async () => {
  ctx.denied.add("enrollments");
  const { result } = setup();
  await act(() => result.current.loadEligibleEnrollments("offering"));
  expect(ctx.getEnrollments).not.toHaveBeenCalled();
});
it("rejects transfer and age override without independent grants", async () => {
  ctx.denied.add("transfer");
  ctx.denied.add("override");
  const { result } = setup();
  await act(() => result.current.loadGroupDetails("one"));
  await expect(
    result.current.transferAthlete("one", "m", {
      targetGroupId: "two",
      effectiveDate: "2026-02-23",
      reason: "move",
    }),
  ).rejects.toMatchObject({ name: "AbortError" });
  await expect(
    result.current.assignAthlete("one", {
      enrollmentId: "e",
      startDate: "2026-02-23",
      ageOverrideJustification: "exception",
    }),
  ).rejects.toMatchObject({ name: "AbortError" });
  expect(ctx.transferAthlete).not.toHaveBeenCalled();
  expect(ctx.assignAthlete).not.toHaveBeenCalled();
});
it("excludes active members and clears stale options on a failed refresh", async () => {
  const { result } = setup();
  await act(() => result.current.loadGroupDetails("one"));
  await act(() => result.current.loadEligibleEnrollments("offering"));
  expect(result.current.availableEnrollments).toEqual([{ id: "eligible" }]);
  ctx.getEnrollments.mockRejectedValueOnce(new Error("unavailable"));
  await act(() => result.current.loadEligibleEnrollments("offering"));
  expect(result.current.availableEnrollments).toEqual([]);
});
it("suppresses notification and reload after leaving during a write", async () => {
  const { result, unmount } = setup();
  await act(() => result.current.loadGroupDetails("one"));
  let finish!: () => void;
  ctx.removeCoach.mockReturnValueOnce(
    new Promise<void>((resolve) => {
      finish = resolve;
    }),
  );
  let pending!: Promise<void>;
  act(() => {
    pending = result.current.removeCoach("one", "coach");
  });
  unmount();
  finish();
  await pending;
  expect(ctx.success).not.toHaveBeenCalled();
  expect(ctx.getGroupById).toHaveBeenCalledTimes(1);
});
it("keeps coach choices when an earlier transfer picker resolves late", async () => {
  const { result } = setup();
  let finish!: (values: unknown[]) => void;
  ctx.getGroups.mockReturnValueOnce(
    new Promise((resolve) => {
      finish = resolve;
    }),
  );
  ctx.getAvailableCoaches.mockResolvedValue([{ staffMemberId: "coach" }]);
  await act(async () => {
    const pending = result.current.loadTransferTargets("offering", "one");
    await result.current.loadAvailableCoaches();
    finish([{ id: "other", status: "Active" }]);
    await pending;
  });
  expect(result.current.otherGroups).toEqual([]);
  expect(result.current.availableCoaches).toEqual([{ staffMemberId: "coach" }]);
});
it("blocks a duplicate submission, then allows a retry after failure", async () => {
  const { result } = setup();
  await act(() => result.current.loadGroupDetails("one"));
  let fail!: (e: Error) => void;
  ctx.removeCoach.mockReturnValueOnce(
    new Promise((_, reject) => {
      fail = reject;
    }),
  );
  await act(async () => {
    const first = result.current.removeCoach("one", "c");
    await expect(result.current.removeCoach("one", "c")).rejects.toMatchObject({
      name: "AbortError",
    });
    fail(new Error("offline"));
    await expect(first).rejects.toThrow("offline");
  });
  expect(result.current.loading).toBe(false);
  await act(() => result.current.removeCoach("one", "c"));
  expect(ctx.removeCoach).toHaveBeenCalledTimes(2);
  expect(ctx.success).toHaveBeenCalledTimes(1);
});
it("rejects pending actions and hides details on view permission revocation", async () => {
  const { result, rerender } = setup();
  await act(() => result.current.loadGroupDetails("one"));
  const remove = result.current.removeCoach;
  ctx.denied.add("view");
  rerender();
  await expect(remove("one", "coach")).rejects.toMatchObject({ name: "AbortError" });
  expect(result.current.group).toBeNull();
  expect(ctx.removeCoach).not.toHaveBeenCalled();
});
