import type { DragEndEvent, DragOverEvent } from "@dnd-kit/core";
import type {
  DropEvaluationResult,
  SwimlaneMode,
  WorkflowKanbanStageConfig,
  WorkflowKanbanSwimlane,
} from "./types";

/** Extracts target stage key from DnD `over` metadata or swimlane/stage IDs. */
export function extractTargetStageKey<TItem>(
  over: DragOverEvent["over"] | DragEndEvent["over"],
  stages: WorkflowKanbanStageConfig<TItem>[],
): string | null {
  if (!over) return null;
  const current = over.data.current;
  if (current?.stageKey) return String(current.stageKey);

  const overIdStr = String(over.id);
  if (overIdStr.startsWith("swimlane::")) {
    const parts = overIdStr.split("::");
    if (parts.length >= 3) return parts[2];
  }
  const matched = stages.find((s) => s.stageKey === overIdStr);
  return matched ? matched.stageKey : null;
}

/** Namespaced sentinel key preventing collisions with real status values named `"Unassigned"`. */
export const UNASSIGNED_STAGE_KEY = "__scripe_unassigned__";

/** Groups Kanban items into stage buckets without inflating `stages[0]` for unknown keys. */
export function groupItemsByStage<TItem>(
  stages: WorkflowKanbanStageConfig<TItem>[],
  items: TItem[],
  getStageKey: (item: TItem) => string,
): Map<string, TItem[]> {
  const map = new Map<string, TItem[]>();
  for (const stage of stages) map.set(stage.stageKey, []);
  for (const item of items) {
    const key = getStageKey(item);
    const list = map.get(key);
    if (list) {
      list.push(item);
    } else {
      const unknownList = map.get(UNASSIGNED_STAGE_KEY);
      if (unknownList) unknownList.push(item);
      else map.set(UNASSIGNED_STAGE_KEY, [item]);
    }
  }
  return map;
}

/** Derives dynamic swimlane definitions from explicit config or `swimlaneField`. */
export function computeKanbanSwimlanes<TItem>(
  swimlaneMode: SwimlaneMode,
  configuredSwimlanes: WorkflowKanbanSwimlane<TItem>[] | undefined,
  swimlaneField: string | ((item: TItem) => string) | undefined,
  items: TItem[],
): WorkflowKanbanSwimlane<TItem>[] {
  if (swimlaneMode === "none") return [];
  if (configuredSwimlanes && configuredSwimlanes.length > 0) return configuredSwimlanes;
  if (!swimlaneField) return [];

  const getSwimlaneVal = (item: TItem): string =>
    typeof swimlaneField === "function"
      ? swimlaneField(item)
      : String((item as any)?.[swimlaneField] ?? "Unassigned");

  const swimlaneSet = new Set<string>();
  for (const item of items) swimlaneSet.add(getSwimlaneVal(item));

  return Array.from(swimlaneSet).map((val) => ({
    id: val,
    label: val,
    filter: (item: TItem) => getSwimlaneVal(item) === val,
  }));
}

export interface ExecuteWorkflowStageTransitionParams<TItem> {
  item: TItem;
  sourceStageKey: string | null;
  targetStageKey: string | null;
  isReadOnly: boolean;
  pendingMoveIdSet: Set<string>;
  evaluateDropTarget?: (item: TItem, targetStageKey: string) => DropEvaluationResult;
  onMoveItem?: (
    item: TItem,
    targetStageKey: string,
    evalResult?: DropEvaluationResult,
  ) => void | Promise<void>;
  setLocalError: (error: string | null) => void;
  targetWipLimit?: number;
  targetItemCount?: number;
  onWipWarning?: (message: string) => void;
  t: (key: string, params?: Record<string, any>) => string;
}

/** Validates 3-state transition rules, blocks duplicates on pending items, and recovers rejected moves. */
export function executeWorkflowStageTransition<TItem>({
  item,
  sourceStageKey,
  targetStageKey,
  isReadOnly,
  pendingMoveIdSet,
  evaluateDropTarget,
  onMoveItem,
  setLocalError,
  targetWipLimit,
  targetItemCount,
  onWipWarning,
  t,
}: ExecuteWorkflowStageTransitionParams<TItem>): void {
  if (isReadOnly || !item || !targetStageKey || targetStageKey === sourceStageKey) return;
  const itemId = String((item as any)?.id ?? "");
  if (itemId && pendingMoveIdSet.has(itemId)) return;

  const evalResult = evaluateDropTarget
    ? evaluateDropTarget(item, targetStageKey)
    : { state: "allowed_instant" as const };

  if (evalResult.state === "blocked") {
    setLocalError(
      evalResult.reason ||
        t("crud.kanban.transitionBlocked", {
          defaultValue: "Transition is not permitted by workflow rules.",
        }),
    );
    return;
  }

  setLocalError(null);
  if (
    targetWipLimit !== undefined &&
    targetItemCount !== undefined &&
    targetItemCount >= targetWipLimit
  ) {
    onWipWarning?.(
      t("crud.kanban.wipExceededWarning", {
        count: targetItemCount + 1,
        limit: targetWipLimit,
        defaultValue: `Moving this card exceeds the stage WIP limit (${targetItemCount + 1} / ${targetWipLimit} loaded).`,
      }),
    );
  }
  const toMoveError = (err: unknown) =>
    err instanceof Error && err.message
      ? err.message
      : t("crud.kanban.moveFailed", {
          defaultValue: "Unable to move item to the selected stage.",
        });

  try {
    const moveResult = onMoveItem?.(item, targetStageKey, evalResult);
    if (moveResult && typeof (moveResult as Promise<unknown>).then === "function") {
      void (moveResult as Promise<unknown>).catch((err: unknown) => {
        setLocalError(toMoveError(err));
      });
    }
  } catch (err: unknown) {
    setLocalError(toMoveError(err));
  }
}
