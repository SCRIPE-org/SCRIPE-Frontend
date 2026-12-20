import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useAttendanceHistory, useAttendanceRegister } from "./useAttendanceViewModel";
import { useAttendanceCorrection } from "./useAttendanceCorrection";

const ctx = vi.hoisted(() => ({
  scope: ["tenant", "user"],
  denied: new Set<string>(),
  success: vi.fn(),
  error: vi.fn(),
  get: vi.fn(),
  history: vi.fn(),
  correct: vi.fn(),
}));
vi.mock("@modules/academy/shared", () => ({
  useAcademyScope: () => ctx.scope,
  ACADEMY_PERMISSIONS: {
    ACADEMY_ATTENDANCE_VIEW: "view",
    ACADEMY_ATTENDANCE_RECORD: "record",
    ACADEMY_ATTENDANCE_OVERRIDE: "override",
  },
}));
vi.mock("@modules/academy/di", () => ({
  useAcademyServiceLocator: () => ({ attendanceRepository: ctx }),
}));
vi.mock("@core/hooks/use-permission", () => ({
  usePermission: (permission: string) => !ctx.denied.has(permission),
}));
vi.mock("@core/hooks/use-enhanced-toast", () => ({ useEnhancedToast: () => ctx }));
vi.mock("./useAttendanceCopy", () => ({
  useAttendanceCopy: () => ({ copy: (key: string) => key }),
}));
const record = { athleteId: "athlete", status: "Present", version: "v1", reason: null };
const register = {
  session: { id: "s", version: "session1", status: "Completed" },
  canCorrect: true,
  canRecord: false,
  rows: [{ athleteId: "athlete", attendance: record }],
};
beforeEach(() => {
  vi.resetAllMocks();
  ctx.denied.clear();
  ctx.get.mockResolvedValue(register);
  ctx.history.mockResolvedValue([]);
  ctx.correct.mockResolvedValue({ ...record, status: "Late", version: "v2" });
});
function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  return renderHook(
    () => {
      const vm = useAttendanceRegister("s", ["tenant", "user"]);
      const history = useAttendanceHistory("s", "athlete");
      const editor = useAttendanceCorrection(
        {
          sessionVersion: vm.query.data?.session.version,
          canCorrect: vm.canCorrect,
          locked: vm.locked,
          correct: vm.correct,
        },
        vm.query.data?.rows[0],
      );
      return { vm, history, editor };
    },
    {
      wrapper: ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    },
  );
}
async function prepare() {
  const hook = setup();
  await waitFor(() =>
    expect(hook.result.current.vm.canCorrect && hook.result.current.history.isSuccess).toBe(true),
  );
  act(() => {
    hook.result.current.editor.setCorrectionStatus("Late");
    hook.result.current.editor.setAuditReason("reviewed");
  });
  return hook;
}
it("reloads the register and the active history once per successful correction", async () => {
  const { result } = await prepare();
  await act(() => result.current.editor.handleSaveCorrection());
  await waitFor(() => expect(ctx.history).toHaveBeenCalledTimes(2));
  expect(ctx.get).toHaveBeenCalledTimes(2);
  expect(ctx.correct).toHaveBeenCalledTimes(1);
  expect(ctx.success).toHaveBeenCalledWith("corrected");
});
it.each(["success", "error"])("suppresses a late %s after closing the session", async (outcome) => {
  const { result, unmount } = await prepare();
  let finish!: () => void;
  ctx.correct.mockReturnValueOnce(
    new Promise((resolve, reject) => {
      finish = () => (outcome === "success" ? resolve(record) : reject(new Error("late")));
    }),
  );
  let pending!: Promise<void>;
  act(() => {
    pending = result.current.editor.handleSaveCorrection();
  });
  await waitFor(() => expect(ctx.correct).toHaveBeenCalledTimes(1));
  unmount();
  finish();
  await pending;
  expect(ctx.get).toHaveBeenCalledTimes(1);
  expect(ctx.history).toHaveBeenCalledTimes(1);
  expect(ctx.success).not.toHaveBeenCalled();
  expect(ctx.error).not.toHaveBeenCalled();
});
it("denies reads and corrections without attendance view access", async () => {
  ctx.denied.add("view");
  const { result } = setup();
  await act(async () => {});
  expect(ctx.get).not.toHaveBeenCalled();
  expect(ctx.history).not.toHaveBeenCalled();
  expect(result.current.vm.canCorrect).toBe(false);
});
it("rejects a retained correction callback after override access is revoked", async () => {
  const { result, rerender } = await prepare();
  const correct = result.current.vm.correct;
  ctx.denied.add("override");
  rerender();
  await act(async () => {
    await correct("athlete", {
      status: "Late",
      expectedVersion: "v1",
      expectedSessionVersion: "session1",
      correctionReason: "reviewed",
    });
  });
  expect(ctx.correct).not.toHaveBeenCalled();
});
