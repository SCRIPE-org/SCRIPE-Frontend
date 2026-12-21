"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  pointerWithin,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragCancelEvent,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { useCrudI18n } from "../hooks/useCrudI18n";
import {
  computeKanbanSwimlanes,
  executeWorkflowStageTransition,
  extractTargetStageKey,
  groupItemsByStage,
} from "./kanbanStateHelpers";
import type { CardDensity, WorkflowKanbanConfig } from "./types";

/**
 * Encapsulates drag sensors, stage/swimlane grouping, and 3-state drop handling for GenericWorkflowKanban.
 */
export function useGenericWorkflowKanbanState<TItem = any>(
  config: WorkflowKanbanConfig<TItem>,
  items: TItem[],
) {
  const { t } = useCrudI18n();
  const {
    stages,
    stageField = "stageKey",
    cardDensity: initialDensity = "standard",
    swimlaneMode = "none",
    swimlaneField,
    swimlanes: configuredSwimlanes,
    evaluateDropTarget,
    onMoveItem,
    pendingMoveIds,
    isReadOnly = false,
  } = config;

  const [activeItem, setActiveItem] = useState<TItem | null>(null);
  const [activeStageKey, setActiveStageKey] = useState<string | null>(null);
  const [overStageKey, setOverStageKey] = useState<string | null>(null);
  const [overSwimlaneKey, setOverSwimlaneKey] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [wipAnnouncement, setWipAnnouncement] = useState<string | null>(null);
  const [densityOverride, setDensityOverride] = useState<{
    base: CardDensity;
    value: CardDensity;
  } | null>(null);

  const currentDensity =
    densityOverride && densityOverride.base === initialDensity
      ? densityOverride.value
      : initialDensity;

  const setCurrentDensity = useCallback(
    (next: CardDensity) => {
      setDensityOverride({ base: initialDensity, value: next });
    },
    [initialDensity],
  );

  const pendingMoveIdSet = useMemo(
    () => new Set((pendingMoveIds ?? []).map(String)),
    [pendingMoveIds],
  );

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const kanbanCollisionDetection: CollisionDetection = useCallback((args) => {
    const pointerCollisions = pointerWithin(args);
    return pointerCollisions.length > 0 ? pointerCollisions : closestCorners(args);
  }, []);

  const getStageKey = useCallback(
    (item: TItem): string =>
      typeof stageField === "function"
        ? stageField(item)
        : String((item as any)?.[stageField] ?? ""),
    [stageField],
  );

  const stageItemsMap = useMemo(
    () => groupItemsByStage(stages, items, getStageKey),
    [stages, items, getStageKey],
  );

  const computedSwimlanes = useMemo(
    () => computeKanbanSwimlanes(swimlaneMode, configuredSwimlanes, swimlaneField, items),
    [swimlaneMode, configuredSwimlanes, swimlaneField, items],
  );

  const attemptStageMove = useCallback(
    (item: TItem, sourceStageKey: string | null, targetStageKey: string | null) => {
      const targetStage = targetStageKey
        ? stages.find((s) => s.stageKey === targetStageKey)
        : undefined;
      const targetItemCount = targetStageKey
        ? (stageItemsMap.get(targetStageKey)?.length ?? 0)
        : undefined;
      setWipAnnouncement(null);
      executeWorkflowStageTransition({
        item,
        sourceStageKey,
        targetStageKey,
        isReadOnly,
        pendingMoveIdSet,
        evaluateDropTarget,
        onMoveItem,
        setLocalError,
        targetWipLimit: targetStage?.wipLimit,
        targetItemCount,
        onWipWarning: setWipAnnouncement,
        t,
      });
    },
    [stages, stageItemsMap, isReadOnly, pendingMoveIdSet, evaluateDropTarget, onMoveItem, t],
  );

  const moveItemToStage = useCallback(
    (item: TItem, targetStageKey: string) => {
      attemptStageMove(item, getStageKey(item), targetStageKey);
    },
    [attemptStageMove, getStageKey],
  );

  const handleDragStart = useCallback(
    (event: DragStartEvent) => {
      if (isReadOnly) return;
      const data = event.active.data.current;
      if (!data?.item) return;
      const itemId = String((data.item as any)?.id ?? "");
      if (itemId && pendingMoveIdSet.has(itemId)) return;
      setActiveItem(data.item as TItem);
      setActiveStageKey(data.stageKey || getStageKey(data.item as TItem));
      setOverStageKey(null);
      setOverSwimlaneKey(null);
      setLocalError(null);
    },
    [isReadOnly, pendingMoveIdSet, getStageKey],
  );

  const handleDragOver = useCallback(
    (event: DragOverEvent) => {
      const { over } = event;
      if (!over) {
        setOverStageKey(null);
        setOverSwimlaneKey(null);
        return;
      }
      setOverStageKey(extractTargetStageKey(over, stages));
      setOverSwimlaneKey(
        over.data.current?.swimlaneKey ? String(over.data.current.swimlaneKey) : null,
      );
    },
    [stages],
  );

  const handleDragCancel = useCallback((_event: DragCancelEvent) => {
    setActiveItem(null);
    setActiveStageKey(null);
    setOverStageKey(null);
    setOverSwimlaneKey(null);
  }, []);

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;
      setOverStageKey(null);
      setOverSwimlaneKey(null);

      if (!over || !active) {
        setActiveItem(null);
        setActiveStageKey(null);
        return;
      }

      const draggedItem = active.data.current?.item as TItem | undefined;
      const sourceStageKey =
        active.data.current?.stageKey || (draggedItem ? getStageKey(draggedItem) : null);
      const targetStageKey = extractTargetStageKey(over, stages);

      if (draggedItem) {
        attemptStageMove(draggedItem, sourceStageKey, targetStageKey);
      }

      setActiveItem(null);
      setActiveStageKey(null);
    },
    [stages, getStageKey, attemptStageMove],
  );

  return {
    activeItem,
    activeStageKey,
    overStageKey,
    overSwimlaneKey,
    localError,
    setLocalError,
    wipAnnouncement,
    setWipAnnouncement,
    currentDensity,
    setCurrentDensity,
    sensors,
    kanbanCollisionDetection,
    getStageKey,
    stageItemsMap,
    computedSwimlanes,
    moveItemToStage,
    handleDragStart,
    handleDragOver,
    handleDragCancel,
    handleDragEnd,
  };
}

/** Tracks whether the active viewport matches the mobile `< md` (`max-width: 767px`) breakpoint. */
export function useIsMobileKanban(): boolean {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }
    const mql = window.matchMedia("(max-width: 767px)");
    const sync = () => setIsMobile(mql.matches);
    sync();
    if (typeof mql.addEventListener === "function") {
      mql.addEventListener("change", sync);
      return () => mql.removeEventListener("change", sync);
    }
    mql.addListener?.(sync);
    return () => mql.removeListener?.(sync);
  }, []);

  return isMobile;
}
