# @core/crud Blueprint

## System Overview
Unified CRUD workspace engine (`@core/crud`) powering tabular (`TanStackCrudTable`), card-grid, split-pane, calendar, tree, and Kanban surfaces, plus MVVM CRUD ViewModel hooks and dynamic custom-field extensions across `SCRIPE-Frontend`.

## Local Interface & Invariants
- **Barrel (`./index.ts`)**: exports `./types`, `./kanban`, `./table`, `./views`, `./components/generic-crud-view`, `./components/crud-status-tabs`, `./components/generic-modal`, `./components/generic-select`, `./components/generic-tree-view`, `./customFieldsExtension`, `./hooks/useCrudViewModel`, `./hooks/useCrudI18n`, `./hooks/useGenericMutations`, `./hooks/useGenericQuery`
- **Core Contracts (`./types.ts`, `./customFieldsExtension.tsx`)**: `BaseEntity`, `PaginatedResult<T>`, `CrudState<T>`, `useCustomFieldsFormFields`, `useCustomFieldColumns`, `decodeCustomFieldName`, `getCustomFieldsExtension` (uses `CrudColumn` from `TanStackCrudTable` / `generic-crud-view`)
- **Retirement Invariant**: `GenericTable` (`generic-table.tsx`) is permanently retired; zero runtime imports or JSX usages exist.

## Subdirectories & System Boundaries
- **table**: [./table/EGM.md](./table/EGM.md) - Canonical `TanStackCrudTable` engine (`@tanstack/react-table` + `@tanstack/react-virtual`).
- **views**: [./views/EGM.md](./views/EGM.md) - `CrudCardGridSection`, `CrudSplitPaneSection`, and `CrudCalendarSection`.
- **components**: [./components/EGM.md](./components/EGM.md) - `GenericCrudView`, `CrudStatusTabs`, `GenericModal`, `GenericSelect`, `GenericTreeView`, and `MaskedCustomFieldCell`.
- **hooks**: [./hooks/EGM.md](./hooks/EGM.md) - `useCrudViewModel`, `useGenericQuery`, `useGenericMutations`, and `useCrudI18n`.
- **kanban**: [./kanban/EGM.md](./kanban/EGM.md) - `GenericWorkflowKanban` and `@dnd-kit` stage/swimlane primitives.

## Global Invariants
- **Tailwind 3.4.17 & `FE-037` Compliance**: All CRUD surfaces use flat-matte `nx-*` / semantic tokens without `nx-*/<alpha>` opacity modifiers or Tailwind v4 utilities.
- **Store Hydration & PBAC Discipline**: Queries wait for `_hasHydrated`, and create/edit/delete/export controls enforce `usePermission` / `useIsFieldRestricted`.

## Global Side Effects
- Dispatches TanStack Query fetches/mutations, triggers `useEnhancedToast` notifications, and downloads sanitized CSV/export blobs.

## System Verification
- Run: `pnpm --dir SCRIPE-Frontend exec vitest run src/core/crud/`
- Run: `scripe arch-check --target frontend`
- Run: `scripe build frontend`
