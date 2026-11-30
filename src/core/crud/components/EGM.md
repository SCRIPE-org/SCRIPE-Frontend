# @core/crud/components

## Overview
Core CRUD presentation surfaces (`GenericCrudView`, `CrudStatusTabs`, `GenericModal`, `GenericSelect`, `GenericTreeView`, `MaskedCustomFieldCell`) and modular select subcomponents (`./select/`).

## Interface
- **Exports**:
  - `./generic-crud-view.tsx`: `GenericCrudView`, `CrudColumn`, `CrudAction`, view-mode switching (`effectiveViewSwitchPosition`, responsive `basis-full sm:basis-auto`), `DataExchangeToolbarActions` integration, `DetailSheet` / `StatGrid` / `TanStackCrudTable` orchestration
  - `./crud-status-tabs.tsx`: `CrudStatusTabs`, `CrudStatusTabsProps`, `CrudStatusTabItem`, `CrudStatusTabTone`
  - `./generic-modal.tsx`: `GenericModal`
  - `./generic-select.tsx` + `./select/`: `GenericSelect`, `GenericSelectProps`, `GenericSelectOption` (`select-option-row.tsx`, `select-panel.tsx`, `select-trigger.tsx`, `use-select-options.ts`)
  - `./generic-tree-view.tsx`: `GenericTreeView`, `GenericTreeViewProps`, `TreePermissions`
  - `./generic-chart.tsx`, `./MaskedCustomFieldCell.tsx`

## Invariants
- **Table & Contrast Convergence**: `GenericCrudView` renders `TanStackCrudTable` for all tabular views; `CrudStatusTabs` uses semantic `nx-*` / tone badges with WCAG AA contrast across Dark and Light themes and full RTL ArrowLeft/ArrowRight keyboard navigation.
- **PBAC & Field Security Enforcement**: Actions and form fields respect `usePermission` / `usePermissions` / `useIsFieldRestricted` and neutralize CSV exports with `sanitizeCsvCell`.
- **Single Modal & Select Primitives**: Form modals and searchable selectors compose `@core/ui` primitives without bypassing design tokens.

## Side Effects
- Invokes CRUD query/mutation callbacks, opens `DetailSheet` / `GenericModal` / `ConfirmationDialog`, and triggers browser CSV downloads through sanitized blobs.

## Verification
- Run: `pnpm --dir SCRIPE-Frontend exec vitest run src/core/crud/`
- Run: `scripe arch-check --target frontend`
