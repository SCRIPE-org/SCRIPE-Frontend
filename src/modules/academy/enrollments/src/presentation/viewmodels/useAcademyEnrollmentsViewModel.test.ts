import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";
import { useAcademyEnrollmentsViewModel } from "./useAcademyEnrollmentsViewModel";
import type { IAcademyEnrollmentsRepository } from "../../domain/interfaces/IAcademyEnrollmentsRepository";
import type { AcademyEnrollment } from "../../domain/entities/AcademyEnrollment";

const permState = vi.hoisted(() => ({ allow: true, tenant: "first", user: "one" }));

vi.mock("@modules/academy/shared", async (original) => ({
  ...(await original<typeof import("@modules/academy/shared")>()),
  useAcademyScope: () => [permState.tenant, permState.user],
}));

vi.mock("@core/hooks/use-permission", () => ({
  usePermission: () => permState.allow,
}));
const translate = (k: string) => k;
vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ t: translate, language: "en", direction: "ltr" }),
}));
vi.mock("@core/hooks/use-enhanced-toast", () => ({
  useEnhancedToast: () => ({
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
  }),
}));
const locator = vi.hoisted(() => ({ sessionsRepository: { list: vi.fn() } }));
vi.mock("@modules/academy/di", () => ({
  useAcademyServiceLocator: () => locator,
}));

describe("enrollment request ownership", () => {
  beforeEach(() => {
    Object.assign(permState, { allow: true, tenant: "first", user: "one" });
  });
  const row = (id: string) => ({ id }) as AcademyEnrollment;
  function setup() {
    const getEnrollments = vi.fn(async () => [row("current")]);
    const withdrawEnrollment = vi.fn(async () => row("withdrawn"));
    const repository = {
      getEnrollments,
      withdrawEnrollment,
    } as unknown as IAcademyEnrollmentsRepository;
    return {
      getEnrollments,
      withdrawEnrollment,
      mount: () => renderHook(() => useAcademyEnrollmentsViewModel(repository)),
    };
  }
  it("ignores a late list after filtering", async () => {
    const { getEnrollments, mount } = setup();
    const old = Promise.withResolvers<AcademyEnrollment[]>();
    getEnrollments.mockReturnValueOnce(old.promise);
    const { result } = mount();
    await waitFor(() => expect(getEnrollments).toHaveBeenCalledTimes(1));
    act(() => result.current.setStatusFilter("Active"));
    await waitFor(() => expect(result.current.enrollments).toEqual([row("current")]));
    await act(async () => {
      old.resolve([row("late")]);
      await old.promise;
    });
    expect(result.current.enrollments).toEqual([row("current")]);
  });
  it.each(["tenant", "user", "allow"] as const)(
    "rejects an old confirmation after changing %s",
    async (key) => {
      const { mount, withdrawEnrollment } = setup();
      const { result, rerender } = mount();
      await waitFor(() => expect(result.current.enrollments).toEqual([row("current")]));
      const confirm = result.current.withdrawEnrollment;
      if (key === "allow") permState.allow = false;
      else permState[key] = "second";
      rerender();
      await act(async () => {
        await expect(confirm("current")).rejects.toMatchObject({ name: "AbortError" });
      });
      expect(withdrawEnrollment).not.toHaveBeenCalled();
    },
  );
  it("does not apply a completed withdrawal to another user", async () => {
    const { mount, withdrawEnrollment } = setup();
    const pending = Promise.withResolvers<AcademyEnrollment>();
    withdrawEnrollment.mockReturnValueOnce(pending.promise);
    const { result, rerender } = mount();
    await waitFor(() => expect(result.current.enrollments).toEqual([row("current")]));
    let request!: Promise<AcademyEnrollment>;
    act(() => {
      request = result.current.withdrawEnrollment("current");
    });
    permState.user = "second";
    rerender();
    await act(async () => {
      pending.resolve(row("late"));
      await expect(request).rejects.toMatchObject({ name: "AbortError" });
    });
    expect(result.current.enrollments).toEqual([row("current")]);
  });

  it("repeats a list read that overlaps a successful withdrawal", async () => {
    const { getEnrollments, mount } = setup();
    const old = Promise.withResolvers<AcademyEnrollment[]>();
    getEnrollments.mockReturnValueOnce(old.promise).mockResolvedValueOnce([row("withdrawn")]);
    const { result } = mount();
    await waitFor(() => expect(getEnrollments).toHaveBeenCalledTimes(1));
    await act(async () => {
      await result.current.withdrawEnrollment("current");
      old.resolve([row("previous")]);
      await old.promise;
    });
    await waitFor(() => expect(result.current.enrollments).toEqual([row("withdrawn")]));
    expect(getEnrollments).toHaveBeenCalledTimes(2);
  });
});
