# @core/crud/kanban

## Overview

Domain-independent responsive workflow Kanban board engine (`GenericWorkflowKanban`) built on `@dnd-kit/*` and `@tanstack/react-virtual`. On `>= md`, renders equal-height matte columns (`min-w-[256px] flex-1 max-w-[440px]`), swimlanes, calm dashed empty lanes, bottom dashed quick-add CTAs, multi-card selection, pending-move locking, and a board summary status bar (`N items · M stages | Grouped by stage`). Below `md` (`< 768px`), switches cleanly to a single-stage mobile navigator (`KanbanMobileStageView`) with stage-picker (`KanbanStagePickerSheet`) and **Move to stage** (`KanbanMoveStageSheet`) `@core/ui/sheet` bottom sheets honoring the exact 3-state workflow validation contract.

## Interface & Modular Structure (`<= 260L` Invariant)

- **Barrel (`./index.ts`)**: re-exports `./types`, `./KanbanSortableCard`, `./KanbanStageColumn`, `./KanbanSwimlaneSection`, `./KanbanMobileStageView`, `./KanbanMoveStageSheet`, `./GenericWorkflowKanban`.
- **Modular File Decomposition (100% of non-test `.ts`/`.tsx` files strictly `<= 260` lines)**:
  - `GenericWorkflowKanban.tsx` (`<= 240L`) - Root `DndContext` / responsive `< md` orchestrator, swimlane/flat `items-stretch` layout, `hideToolbar` integration, and bottom `KanbanBoardStatusBar`.
  - `GenericWorkflowKanbanToolbar.tsx` (`<= 160L`) - Standalone toolbar, validation alert, and shared `KanbanBoardStatusBar`.
  - `GenericWorkflowKanbanDragOverlay.tsx` (`<= 85L`) - Floating drag preview rendered at `zIndex={1060}` with calibrated `--nx-accent` ring.
  - `KanbanStageColumn.tsx` (`<= 210L`), `KanbanStageColumnHeader.tsx` (`<= 200L`), `KanbanStageColumnList.tsx` (`<= 220L`) - Equal-height matte columns (`bg-nx-surface` / `border-nx-line`), stage dot + count pill + `headerSummary`, virtualized cards, calm `min-h-[72px]` dashed `Drop here` lane, and bottom dashed quick-add CTA (`color-mix` border, zero `nx-*/alpha`).
  - `KanbanMobileStageView.tsx` (`<= 220L`), `KanbanStagePickerSheet.tsx` (`<= 220L`), `KanbanMobileStageCard.tsx` (`<= 130L`), `KanbanMoveStageSheet.tsx` (`<= 180L`) - Mobile `< md` (`390px`) single-stage navigator (`< [• Stage (N) v] Total · Stage X of Y >`), `[data-testid="kanban-stage-picker-sheet"]` (`Select stage`), stacked full-width cards with 2-line wrapped titles (`line-clamp-2`, zero overlap against the stage-move button) and `+ Add` footer CTA, plus `[data-testid="kanban-move-stage-sheet"]` (`Move to stage` `@core/ui/sheet` `side="bottom"` with single crisp transition-screen indicator on `allowed_screen_required`).
  - `KanbanSortableCard.tsx` (`<= 230L`), `KanbanCardAffordances.tsx` (`<= 130L`), `KanbanDefaultCardBody.tsx` (`<= 95L`), `KanbanCardStageMoveMenu.tsx` (`<= 140L`) - Full-card drag surface, shared `KanbanStageDot`, multi-select checkbox, `pendingMoveIds` lock/spinner, and Signal-Lime hover/focus ring.
  - `KanbanSwimlaneSection.tsx`, `useGenericWorkflowKanbanState.ts` (includes `useIsMobileKanban`), `kanbanStateHelpers.ts`, `kanbanStageStyleUtils.ts`, `types.ts`.

## Invariants

- **Unified 3-State Transition Guard**: Desktop drag-and-drop, `KanbanCardStageMoveMenu`, and mobile `KanbanMoveStageSheet` all evaluate `evaluateDropTarget` -> `DropEvaluationResult` (`allowed_instant`, `allowed_screen_required`, `blocked`) and route mutations through `executeWorkflowStageTransition`.
- **Strict File Budget (`<= 260` Lines)**: Every source file in `src/core/crud/kanban/` must remain `<= 260` lines (with `KanbanMobileStageView.tsx <= 220L` and `KanbanMoveStageSheet.tsx <= 180L`).
- **100% Domain Independence & Token Safety (`FE-037`)**: Zero `@modules/*` imports, zero `nx-*/<alpha>` opacity modifiers, and full EN/AR RTL parity.

## Verification

- Run: `pnpm --dir SCRIPE-Frontend exec vitest run src/core/crud/kanban/ src/modules/crm/__tests__/crmLocalizationAndArchGate.test.ts`
- Run: `node .agents/skills/design-taste-frontend/scripts/lint.mjs SCRIPE-Frontend/src/core/crud/kanban --app`
- Run: `pnpm --dir SCRIPE-Frontend exec oxlint src/core/crud/kanban/`
