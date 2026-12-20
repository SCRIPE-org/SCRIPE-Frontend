import type { CrudColumn } from "../crud-columns-actions";
import type { CrudConfig } from "../crud-config";
import { UNASSIGNED_STAGE_KEY } from "./kanbanStateHelpers";
import type { WorkflowKanbanConfig, WorkflowKanbanStageConfig } from "./types";

type BoardOptions<T> = Pick<
  CrudConfig<T>,
  | "workflowKanbanConfig"
  | "kanbanColumns"
  | "kanbanGroupField"
  | "onKanbanItemMove"
  | "renderKanbanCard"
  | "getItemDisplayName"
  | "integratedToolbar"
>;

/** Adapt simple CRUD boards while keeping explicit workflow policies intact. */
export function resolveCrudBoard<T>(
  config: BoardOptions<T> | undefined,
  columns: readonly Pick<CrudColumn<T>, "key">[],
  items: readonly T[],
  t: (key: string) => string,
): WorkflowKanbanConfig<T> {
  const workflow = config?.workflowKanbanConfig;
  if (workflow) return config?.integratedToolbar ? { ...workflow, hideToolbar: true } : workflow;

  const field =
    config?.kanbanGroupField ||
    columns.find((c) => /status|state|stage|phase|category|type/i.test(c.key))?.key ||
    columns[0]?.key ||
    "status";
  const explicit = config?.kanbanColumns;
  function stageOf(item: T) {
    const raw = (item as Record<string, unknown>)?.[field];
    return raw == null || raw === "" ? UNASSIGNED_STAGE_KEY : String(raw);
  }

  const stages: WorkflowKanbanStageConfig<T>[] = explicit?.length
    ? explicit.map((col) => ({
        stageKey: col.value,
        label: col.label,
        colorClass: col.colorClass,
        swatchClass: col.dotClass,
        headerClass: col.headerClass,
        columnClass: col.columnClass,
        icon: col.icon,
        headerSummary: col.summary,
      }))
    : Array.from(new Set(items.map(stageOf)), (stageKey) => ({
        stageKey,
        label: stageKey === UNASSIGNED_STAGE_KEY ? t("crud.kanban.unassigned") : stageKey,
      }));
  return {
    stages: stages.length ? stages : [{ stageKey: "All", label: t("common.all") }],
    stageField: explicit?.length ? field : stageOf,
    onMoveItem: (item, stage) => config?.onKanbanItemMove?.(item, stage),
    renderCard: config?.renderKanbanCard,
    getItemDisplayName: config?.getItemDisplayName,
    ...(config?.integratedToolbar ? { hideToolbar: true } : {}),
  };
}
