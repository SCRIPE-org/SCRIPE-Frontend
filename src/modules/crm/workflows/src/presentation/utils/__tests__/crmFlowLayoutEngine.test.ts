import { afterEach, describe, expect, it, vi } from "vitest";
import { applyDagreLayout, applyElkLayout } from "../crmFlowLayoutEngine";

const stages = [
  {
    stageKey: "intake",
    labelEn: "Intake",
    labelAr: "استقبال",
    order: 1,
    slaDays: 1,
    probability: 10,
    isTerminalWon: false,
    isTerminalLost: false,
    requiredExitFields: [],
    x: 0,
    y: 0,
  },
];

class LayoutWorker {
  onmessage?: (event: { data: unknown }) => void;
  onerror?: () => void;
  terminate = vi.fn();
  postMessage = vi.fn();
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("CRM layout worker", () => {
  it.each([
    [false, "RIGHT"],
    [true, "LEFT"],
  ] as const)("runs ELK only for nonempty layouts, isAr=%s", async (isAr, direction) => {
    const worker = new LayoutWorker();
    const create = vi.fn(function () {
      return worker;
    });
    vi.stubGlobal("Worker", create);
    await applyElkLayout([], [], { isAr });
    expect(create).not.toHaveBeenCalled();
    worker.postMessage.mockImplementation(({ cmd, id }) => {
      const data = cmd === "layout" ? { children: [{ id: "intake", x: 125, y: 60 }] } : {};
      worker.onmessage?.({ data: { id, data } });
    });
    const positions = await applyElkLayout(stages, [], { isAr });
    expect(create).toHaveBeenCalledOnce();
    expect(worker.postMessage.mock.calls[1][0].graph.layoutOptions["elk.direction"]).toBe(
      direction,
    );
    expect(positions.get("intake")).toEqual({ x: 125, y: 60 });
    expect(worker.terminate).toHaveBeenCalledOnce();
  });

  it("uses Dagre when workers are unavailable", async () => {
    vi.stubGlobal("Worker", undefined);
    expect(await applyElkLayout(stages, [])).toEqual(applyDagreLayout(stages, []));
  });

  it.each(["load error", "timeout"])("cleans up and falls back on %s", async (failure) => {
    vi.useFakeTimers();
    const worker = new LayoutWorker();
    vi.stubGlobal("Worker", function () {
      return worker;
    });
    const layout = applyElkLayout(stages, [], { isAr: true });
    if (failure === "load error") worker.onerror?.();
    else await vi.advanceTimersByTimeAsync(15_000);
    expect(await layout).toEqual(applyDagreLayout(stages, [], { isAr: true }));
    expect(worker.terminate).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
  });
});
