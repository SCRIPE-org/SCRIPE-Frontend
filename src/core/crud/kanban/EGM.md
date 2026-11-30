# @core/crud/kanban

## Overview
Drag-and-drop workflow Kanban board primitives (`GenericWorkflowKanban`) built on `@dnd-kit/*` with swimlanes, stage headers, and density controls.

## Interface
- **Barrel (`./index.ts`)**: re-exports `./types`, `./KanbanSortableCard`, `./KanbanStageColumn`, `./KanbanSwimlaneSection`, `./GenericWorkflowKanban`
- **Internal Helpers**: `GenericWorkflowKanbanDragOverlay.tsx`, `GenericWorkflowKanbanToolbar.tsx`, `KanbanStageColumnHeader.tsx`, `kanbanStageStyleUtils.ts`, `useGenericWorkflowKanbanState.ts`

## Invariants
- **Drop Evaluation Guard**: Stage transitions evaluate `DropEvaluationResult` / `DropState` before committing optimistic or server mutations.
- **Token-Safe Stage Styling**: `kanbanStageStyleUtils.ts` resolves flat-matte Nexus surface/border tokens rather than arbitrary unbacked color utilities.

## Side Effects
- Manages `@dnd-kit` drag-and-drop state, swimlane grouping, and card density preferences in React state and invokes consumer transition handlers.

## Verification
- Run: `pnpm --dir SCRIPE-Frontend exec vitest run src/core/crud/`
- Run: `scripe build frontend`
