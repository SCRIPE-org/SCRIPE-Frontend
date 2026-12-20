import { describe, it, expect, vi } from "vitest";
import { ar } from "@core/locales/ar";
import { en } from "@core/locales/en";
import {
  executeWorkflowStageTransition,
  groupItemsByStage,
  UNASSIGNED_STAGE_KEY,
} from "./kanbanStateHelpers";
import { resolveCrudBoard } from "./resolveCrudBoard";

describe("CRUD board configuration", () => {
  it.each([en, ar])(
    "keeps missing values out of the first stage and preserves machine keys",
    (dict) => {
      const t = (key: string) =>
        key === "crud.kanban.unassigned" ? dict.crud.kanban.unassigned : dict.common.all;
      const rows = [
        { status: "Active" },
        { status: null },
        { status: "" },
        { status: 0 },
        { status: "Active" },
        {},
      ];
      const board = resolveCrudBoard(undefined, [{ key: "name" }, { key: "status" }], rows, t);
      const stageOf = board.stageField;
      if (typeof stageOf !== "function") throw Error("Missing inferred resolver");
      expect(board.stages.map((s) => s.stageKey)).toEqual(["Active", UNASSIGNED_STAGE_KEY, "0"]);
      expect(board.stages[1].label).toBe(dict.crud.kanban.unassigned);
      const buckets = groupItemsByStage(board.stages, rows, stageOf);
      expect(buckets.get(UNASSIGNED_STAGE_KEY)).toEqual([rows[1], rows[2], rows[5]]);
      expect(buckets.get("Active")).toEqual([rows[0], rows[4]]);
      expect(buckets.get("0")).toEqual([rows[3]]);
      expect(resolveCrudBoard(undefined, [], [], t).stages).toEqual([
        { stageKey: "All", label: dict.common.all },
      ]);
    },
  );
  it("isolates unknown stage keys and literal 'Unassigned' values without inflating stages[0]", () => {
    const t = (key: string) => (key === "crud.kanban.unassigned" ? "Unassigned" : "All");
    const rows = [
      { id: "1", status: "Active" },
      { id: "2", status: "Unassigned" },
      { id: "3", status: null },
      { id: "4", status: "OrphanStage" },
    ];
    const board = resolveCrudBoard(undefined, [{ key: "status" }], rows, t);
    expect(board.stages.map((s) => s.stageKey)).toEqual([
      "Active",
      "Unassigned",
      UNASSIGNED_STAGE_KEY,
      "OrphanStage",
    ]);

    const explicitBuckets = groupItemsByStage(
      [{ stageKey: "Active", label: "Active" }],
      rows,
      (item) => item.status ?? "",
    );
    expect(explicitBuckets.get("Active")).toEqual([rows[0]]);
    expect(explicitBuckets.get(UNASSIGNED_STAGE_KEY)).toEqual([rows[1], rows[2], rows[3]]);
  });
  it("emits a soft WIP warning without blocking transition when target stage reaches wipLimit", () => {
    const onMoveItem = vi.fn();
    const onWipWarning = vi.fn();
    executeWorkflowStageTransition({
      item: { id: "card-3", stageKey: "todo" },
      sourceStageKey: "todo",
      targetStageKey: "doing",
      isReadOnly: false,
      pendingMoveIdSet: new Set(),
      onMoveItem,
      setLocalError: vi.fn(),
      targetWipLimit: 2,
      targetItemCount: 2,
      onWipWarning,
      t: (_key, params) => String(params?.defaultValue ?? ""),
    });
    expect(onWipWarning).toHaveBeenCalledWith(expect.stringContaining("3 / 2"));
    expect(onMoveItem).toHaveBeenCalledTimes(1);
  });
  it("preserves ordered columns, summary callbacks and async move results", async () => {
    const row = { id: "a", phase: "one" };
    const move = vi.fn(async () => {
      throw new Error("move refused");
    });
    const summary = vi.fn(() => "badge");
    const board = resolveCrudBoard(
      {
        kanbanGroupField: "phase",
        kanbanColumns: [
          { value: "two", label: "ثان", summary },
          { value: "one", label: "أول" },
        ],
        onKanbanItemMove: move,
      },
      [],
      [row],
      vi.fn(),
    );
    expect(board.stageField).toBe("phase");
    expect(board.stages.map((s) => s.stageKey)).toEqual(["two", "one"]);
    expect(board.stages[0].headerSummary).toBe(summary);
    await expect(board.onMoveItem?.(row, "two")).rejects.toThrow("move refused");
    expect(move).toHaveBeenCalledWith(row, "two");
  });
  it("keeps workflow policies intact while suppressing duplicate toolbars", () => {
    const workflow = {
      stages: [{ stageKey: "open", label: "Open" }],
      isReadOnly: true,
      hideToolbar: false,
    };
    expect(resolveCrudBoard({ workflowKanbanConfig: workflow }, [], [], vi.fn())).toBe(workflow);
    expect(
      resolveCrudBoard(
        { workflowKanbanConfig: workflow, integratedToolbar: true },
        [],
        [],
        vi.fn(),
      ),
    ).toEqual({ ...workflow, hideToolbar: true });
    expect(workflow.hideToolbar).toBe(false);
  });
});
