# @core/crud Blueprint

## System Overview

Unified CRUD & Responsive Data Workbench engine (`@core/crud`) powering tabular (`TanStackCrudTable`), persistent per-tenant/per-user column & layout preferences (`useDataGridPreferences`), composable cell primitives (`@core/crud/cells`), right-side detail inspection (`CrudDetailDrawer`), responsive workflow Kanban (`GenericWorkflowKanban` + `KanbanMobileStageView`), card-grid, split-pane (`operational-split`), calendar, and tree surfaces, plus MVVM CRUD ViewModel hooks, end-to-end server-side sorting, PBAC/FLS enforcement, and dynamic custom-field extensions across all 14 module trees in `SCRIPE-Frontend`.

## Local Interface & Frozen Contracts

- **Barrel (`./index.ts`)**: re-exports `./types`, `./cells`, `./kanban`, `./table`, `./views`, `./components/generic-crud-view`, `./components/crud-detail-drawer`, `./components/crud-status-tabs`, `./components/generic-modal`, `./components/generic-select`, `./customFieldsExtension`, `./hooks/useCrudViewModel`, `./hooks/useCrudI18n`, `./hooks/useGenericMutations`, `./hooks/useGenericQuery`.
- **Core Contracts (`./types.ts`, `./crud-columns-actions.ts`, `./crud-config.ts`, `./components/crud-detail-drawer.tsx`, `./customFieldsExtension.tsx`)**:
  - `BaseEntity`, `PaginatedResult<T>`, `CrudState<T>`, `CrudColumn<T>`, `CrudConfig<T>`, `CrudSavedView`, `CrudColumnPriority` (`"core" | "secondary" | "detail"`), `CrudColumnAlign` (`"start" | "center" | "end"`), `CrudTableDensity` (`"compact" | "comfortable"`), `CrudSortDirection` (`"asc" | "desc"`), `CrudDetailDrawerHelpers`.
  - Import column and action types directly from `crud-columns-actions.ts` inside the grid, Kanban and view components. The composition layer owns `crud-config.ts`. The existing `GenericCrudView` file and `@core/crud` keep their public type exports.
  - **2-Arg Column Renderer Rule**: `CrudColumn.render` has signature `(value: any, item: TItem, index: number) => React.ReactNode` where `arg0` is `item[col.key]` and `arg1` is the full row `item`. Never write 1-arg `(row) => ...` or `({ item }) => ...` renderers.
  - **Persistent DataGrid Preferences (`useDataGridPreferences` & `DataGridColumnsPanel`)**:
    - Keyed under `scripe:datagrid:v1:${tenantId || "default"}:${userId || "anon"}:${tableId}` (auto-derived in `GenericCrudView` via `resolveCrudTableId`), storing `columnVisibility`, `columnOrder`, `columnSizing`, `density`, `viewMode`, and `summaryExpanded`.
    - `DataGridColumnsPanel` (shared across desktop Popover and mobile Bottom Sheet) provides live column search, `locked: true` primary column enforcement (`Lock` indicator, disabled toggle/drag), drag-and-drop + accessible Up/Down keyboard reordering, layout-hidden count readout, and `Restore default columns`.
  - **End-to-End Server-Side Sorting**:
    - `useCrudViewModel` (`sortBy`, `sortDirection`, `handleSortChange`, `clearSort`) forwards automatically through `GenericCrudView` (unless `clientSideSorting: true`) into `TanStackCrudTable` (`sortColumn`, `sortDirection`, `onSortChange`, `manualSorting: true`, case-insensitive `resolveSortColumnKey`), mapping directly to backend `[FromQuery] string? sortBy, string? sortDirection` endpoints backed by typed repository allowlists and deterministic `.ThenBy(Id)` tie-breakers.
  - **Safe Row Clicks & `CrudDetailDrawer`**:
    - `onRowClick`, `getRowHref`, and `renderDetailDrawer` (rendering `CrudDetailDrawer` `[data-testid="crud-detail-drawer"]` with sticky `More` dropdown and Signal-Lime `Edit` footer) enforce `isInteractiveEventTarget` + `sanitizeHttpUrl(..., { allowRelative: true })` so nested checkboxes, buttons, links, switches, and `...` action menus never trigger unintended row navigation or drawer opens.
  - **Responsive Container-Width Priority & Zero Horizontal Scroll**:
    - `resolveEffectiveColumnVisibility` combines `priority` (`"core" | "secondary" | "detail"`) with live container measurement (`estimateResponsiveColumnWidthPx`, `CELL_HORIZONTAL_OVERHEAD_PX = 32`, `NARROW_PRIMARY_COL_MAX_MIN_WIDTH_PX = 144`, `CONTAINER_BUDGET_BUFFER_PX = 16`) to trim lowest-priority columns progressively (`detail` -> `secondary` -> non-numeric `core` -> `core`) without mutating persisted `columnVisibility`, achieving zero horizontal table scroll across `1920px`, `1440px`, `1280px` (paired with `NexusLayout` auto-collapsed secondary sidebar at `<= 1280px`), `1024px`, and `768px`, while `< md` (`390px`) switches to the 3-line scannable `DataGridMobileList`.
  - **Unified Compact Shell (`GenericCrudView`) & Mobile Kanban**:
    - `PageHeader` integration: passes `compact={Boolean(config?.integratedToolbar)}` for tighter data-first vertical rhythm (`PageHeader` also supports `metaCollapsible` / `defaultMetaCollapsed` for record headers).
    - Collapsible `Summary v` & `KpiCompactStrip`: supports `summaryContent`, `defaultSummaryCollapsed`, and `KpiCompactStrip` (`kpiStyle="compact"`, `kpiCollapsible`, `defaultKpiCollapsed`, SSR-safe `< md` collapse via `kpi-compact-mobile-summary`), docking a compact `Summary v` toggle (`crud-summary-toggle` / `crud-mobile-summary-toggle`) into the underline tabs trailing slot when collapsed.
    - `CrudStatusTabs` (`statusTabsVariant="underline" | "pills"`): `underline` renders a full-width `border-b border-nx-line` bar with a `2px` `--nx-accent-fill` active bottom indicator and unclipped horizontal scrolling on tablet/mobile.
    - `integratedToolbar`: docks search (`debounceMs` default `300ms` + inline `X` clear), right-side `Filters` sheet triggers (`toolbarFilters`, `toolbarActiveFilterCount`, `toolbarAppliedFilters`), `savedViews`, `toolbarContent`, `Sort`, `Group`, `Columns`, `View options`, Data Exchange actions, and an `< xl` icon-only View Switcher (`hidden xl:inline` text labels so `1280px`/`1024px`/`768px` toolbars remain single-row, plus `< md` `crud-mobile-view-trigger` dropdown).
    - **Single Bulk-Bar Ownership (`ownsBulkBarInTable`)**: when `activeViewMode === "Table"` and `enableBulkActions === true`, `GenericCrudView` delegates `permittedBulkActions` exclusively to `TanStackCrudTable`'s `[data-testid="datagrid-bulk-bar"]`.
    - **Mobile Single-Stage Kanban (`< md`)**: `GenericWorkflowKanban` switches to `KanbanMobileStageView`, `KanbanStagePickerSheet`, `KanbanMobileStageCard`, and `KanbanMoveStageSheet` (`side="bottom"`), enforcing the identical 3-state `evaluateDropTarget` contract (`allowed_instant`, `allowed_screen_required`, `blocked`).
- **Retirement Invariant**: `GenericTable` (`generic-table.tsx`) is permanently retired; zero runtime imports or JSX usages exist.

## Subdirectories & System Boundaries

- **cells**: [./cells/EGM.md](./cells/EGM.md) - Domain-independent composable cell kit (`CellIdentity`, `CellStatusDot`, `CellAvatar`, `CellNumeric`, `CellProgress`, `CellDate`) + unlimited `React.ReactNode` composition.
- **table**: [./table/EGM.md](./table/EGM.md) - Canonical `TanStackCrudTable` Responsive Data Workbench (`@tanstack/react-table` + `@tanstack/react-virtual`), `useDataGridPreferences`, `DataGridColumnsPanel`, `DataGridToolbar`, `DataGridFooter`, `DataGridMobileList`, and `dataGridUtils`.
- **kanban**: [./kanban/EGM.md](./kanban/EGM.md) - Modular `GenericWorkflowKanban` (`<= 260L` per file, `256px` desktop lanes, 3-state `KanbanCardStageMoveMenu`, and `< md` `KanbanMobileStageView` + `KanbanStagePickerSheet` + `KanbanMoveStageSheet`).
- **components**: [./components/EGM.md](./components/EGM.md) - `GenericCrudView`, `CrudDetailDrawer`, `KpiCompactStrip`, `CrudStatusTabs`, `GenericModal`, `GenericSelect`, and `MaskedCustomFieldCell`.
- **views**: [./views/EGM.md](./views/EGM.md) - `CrudCardGridSection`, `CrudSplitPaneSection`, and `CrudCalendarSection`.
- **hooks**: [./hooks/EGM.md](./hooks/EGM.md) - `useCrudViewModel` (with additive server-side `sortBy`/`sortDirection`/`handleSortChange`), `useGenericQuery`, `useGenericMutations`, and `useCrudI18n`.

## Global Invariants

- **100% Domain Independence**: Zero `@modules/*` imports and zero domain-specific nouns inside `@core/crud/**`.
- **Tailwind v4.3.5, `@core/ui/*` & `FE-037` Compliance**: All CRUD surfaces compose `@core/ui/*` primitives (zero raw `<button>`, `<input>`, `<select>`), flat-matte `--nx-*` / semantic tokens using Tailwind v4.3.5 slash-opacity modifiers (e.g. `bg-nx-surface/80`, `border-nx-line/60`, `bg-black/50`) instead of deprecated `<utility>-opacity-*`, and Signal Lime (`#C6FF00`) restricted to primary CTAs / active underline indicators.
- **Store Hydration, PBAC & FLS Discipline**: Queries wait for `_hasHydrated`; create/edit/delete/bulk/export controls enforce `usePermission` / `usePermissions`; static and dynamic custom-field columns filter through `useIsFieldRestricted(config?.resource)`; CSV exports neutralize formulas via `sanitizeCsvCell`.

## Global Side Effects

- Dispatches TanStack Query fetches/mutations, persists tenant/user/table DataGrid preferences in `localStorage`, triggers `useEnhancedToast` notifications, manages modal/drawer/sheet/confirmation lifecycles, and downloads sanitized CSV/export blobs.

## System Verification

- Run: `pnpm --dir SCRIPE-Frontend exec vitest run src/core/crud/`
- Run: `node .agents/skills/design-taste-frontend/scripts/lint.mjs SCRIPE-Frontend/src/core/crud --app`
- Run: `scripe arch-check --target frontend --rules FE-037,FE-034`
- Run: `scripe build frontend`
