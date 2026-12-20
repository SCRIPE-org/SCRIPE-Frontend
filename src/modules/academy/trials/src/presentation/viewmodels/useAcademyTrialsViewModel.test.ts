import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";
import { useAcademyTrialsViewModel } from "./useAcademyTrialsViewModel";
import type { IAcademyTrialsRepository } from "../../domain/interfaces/IAcademyTrialsRepository";
import type { AcademyTrial } from "../../domain/entities/AcademyTrial";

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

describe("trial request ownership", () => {
  beforeEach(() => {
    Object.assign(permState, { allow: true, tenant: "first", user: "one" });
  });
  const row = (id: string) => ({ id }) as AcademyTrial;
  function setup() {
    const getTrials = vi.fn(async () => [row("current")]);
    const decideTrial = vi.fn(async () => row("accepted"));
    const repository = {
      getTrials,
      decideTrial,
    } as unknown as IAcademyTrialsRepository;
    return {
      getTrials,
      decideTrial,
      mount: () => renderHook(() => useAcademyTrialsViewModel(repository)),
    };
  }
  it("ignores a late list after filtering", async () => {
    const { getTrials, mount } = setup();
    const old = Promise.withResolvers<AcademyTrial[]>();
    getTrials.mockReturnValueOnce(old.promise);
    const { result } = mount();
    await waitFor(() => expect(getTrials).toHaveBeenCalledTimes(1));
    act(() => result.current.setStatusFilter("Scheduled"));
    await waitFor(() => expect(result.current.trials).toEqual([row("current")]));
    await act(async () => {
      old.resolve([row("late")]);
      await old.promise;
    });
    expect(result.current.trials).toEqual([row("current")]);
  });
  it.each(["tenant", "user", "allow"] as const)(
    "rejects an old confirmation after changing %s",
    async (key) => {
      const { mount, decideTrial } = setup();
      const { result, rerender } = mount();
      await waitFor(() => expect(result.current.trials).toEqual([row("current")]));
      const confirm = result.current.decideTrial;
      if (key === "allow") permState.allow = false;
      else permState[key] = "second";
      rerender();
      await act(async () => {
        await expect(
          confirm("current", { approved: true, waitlisted: false }),
        ).rejects.toMatchObject({ name: "AbortError" });
      });
      expect(decideTrial).not.toHaveBeenCalled();
    },
  );
  it("does not apply a completed decision to another user", async () => {
    const { mount, decideTrial } = setup();
    const pending = Promise.withResolvers<AcademyTrial>();
    decideTrial.mockReturnValueOnce(pending.promise);
    const { result, rerender } = mount();
    await waitFor(() => expect(result.current.trials).toEqual([row("current")]));
    let request!: Promise<AcademyTrial>;
    act(() => {
      request = result.current.decideTrial("current", { approved: true, waitlisted: false });
    });
    permState.user = "second";
    rerender();
    await act(async () => {
      pending.resolve(row("late"));
      await expect(request).rejects.toMatchObject({ name: "AbortError" });
    });
    expect(result.current.trials).toEqual([row("current")]);
  });

  it("repeats a list read that overlaps a successful decision", async () => {
    const { getTrials, mount } = setup();
    const old = Promise.withResolvers<AcademyTrial[]>();
    getTrials.mockReturnValueOnce(old.promise).mockResolvedValueOnce([row("accepted")]);
    const { result } = mount();
    await waitFor(() => expect(getTrials).toHaveBeenCalledTimes(1));
    await act(async () => {
      await result.current.decideTrial("current", { approved: true, waitlisted: false });
      old.resolve([row("previous")]);
      await old.promise;
    });
    await waitFor(() => expect(result.current.trials).toEqual([row("accepted")]));
    expect(getTrials).toHaveBeenCalledTimes(2);
  });

  it("never replaces the latest sport rubric with a slower response", async () => {
    const first = Promise.withResolvers<{ sportCode: string; criteria: [] }>();
    const latest = { sportCode: "swimming", criteria: [] };
    const repo = {
      getTrials: async () => [],
      getActiveRubric: vi.fn().mockReturnValueOnce(first.promise).mockResolvedValueOnce(latest),
    } as unknown as IAcademyTrialsRepository;
    const { result } = renderHook(() => useAcademyTrialsViewModel(repo));
    let old!: Promise<unknown>;
    act(() => {
      old = result.current.fetchActiveRubric(null, "football");
    });
    await act(async () => {
      await result.current.fetchActiveRubric(null, "swimming");
    });
    expect(result.current.loadingRubric).toBe(false);
    await act(async () => {
      first.resolve({ sportCode: "football", criteria: [] });
      await old;
    });
    expect(result.current.activeRubric).toEqual(latest);
  });
  it("clears the last rubric when loading a different sport fails", async () => {
    const repo = {
      getTrials: async () => [],
      getActiveRubric: vi
        .fn()
        .mockResolvedValueOnce({ sportCode: "football", criteria: [] })
        .mockRejectedValueOnce(new Error("failed")),
    } as unknown as IAcademyTrialsRepository;
    const { result } = renderHook(() => useAcademyTrialsViewModel(repo));
    await act(async () => {
      await result.current.fetchActiveRubric(null, "football");
    });
    await act(async () => {
      await result.current.fetchActiveRubric(null, "swimming");
    });
    expect(result.current.activeRubric).toBeNull();
  });
});
