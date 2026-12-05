# @core/crud/table

## Overview

Canonical `@tanstack/react-table` + `@tanstack/react-virtual` Responsive Data Workbench engine (`TanStackCrudTable`) and modular subcomponents (`DataGridToolbar`, `DataGridColumnsPanel`, `DataGridFooter`, `DataGridMobileList`, `useDataGridPreferences`, `dataGridUtils`) powering all tabular CRUD and operational ledger surfaces across `SCRIPE-Frontend`.

## Interface & Frozen Contracts

- **Barrel (`./index.ts`)**: re-exports `TanStackCrudTable`, `DataGridToolbar`, `DataGridColumnsPanel`, `DataGridFooter`, `DataGridMobileList`, `useDataGridPreferences`, `dataGridUtils`, and all DataGrid contracts from `./types`.
- **Per-Tenant+User+Table Persistence (`./useDataGridPreferences.ts`)**:
  - Storage key: `scripe:datagrid:v1:${tenantId || "default"}:${userId || "anon"}:${tableId}` (active when `tableId` is set and `persistPreferences !== false`), resolved safely via `useAdminContext` and `useAppStore` with SSR and private-mode `try/catch` guards.
  - Persists `columnVisibility`, `columnOrder`, `columnSizing`, `density`, `viewMode`, and `summaryExpanded`; `reconcileDataGridPreferences` validates stored state against live `columns` (prunes stale keys, enforces `locked: true` columns visible, clamps resized widths, and merges newly added columns honoring `defaultHidden`).
- **Engine (`./TanStackCrudTable.tsx` & `./types.ts`)**:
  - Single flush `[data-scripe-grid-surface]` frame supporting `DataGridColumn<TItem>` (`priority`: `"core" | "secondary" | "detail"`, `align`: `"start" | "center" | "end"`, `numeric`, `resizable`, `minWidth` [`96` default], `maxWidth` [`520` default], `defaultHidden`, `locked`, `groupable`, `pin`: `"left" | "right" | "none"`).
  - **2-Arg Column `render` Contract**: invokes `col.render(item[col.key], item, row.index)` — `arg0` is raw value `item[col.key]`, `arg1` is `item: TItem`, `arg2` is `row.index`.
  - **End-to-End Server-Side Sort Enforcement**: whenever `onSortChange` or `onSort` is provided, `manualSorting: true` is active and `getSortedRowModel` is omitted; case-insensitive `resolveSortColumnKey` reconciles backend PascalCase/camelCase `sortBy` keys (`[FromQuery] string? sortBy, string? sortDirection` with typed repository allowlists + `.ThenBy(Id)` tie-breakers), and both column header clicks and `Sort` popover/bottom-sheet selections invoke `onSortChange(columnKey, direction)` while synchronizing `aria-sort` and active header indicators.
  - **Safe Clickable Rows & Links**: supports `onRowClick`, `selectedRowId`, and `getRowHref` (validated via `sanitizeHttpUrl(..., { allowRelative: true })`, Ctrl/Cmd+click & middle-click open-in-new-tab, `Enter`/`Space` keyboard activation, `cursor-pointer` only when clickable) guarded by shared `isInteractiveEventTarget` so checkboxes, buttons, links, switches, and portalled `...` action menus never misfire row clicks.
  - **Responsive Container-Width Priority & Zero Horizontal Scroll (`./dataGridUtils.ts`)**:
    - `resolveEffectiveColumnVisibility` computes visible columns across `>= 1440px` (all non-hidden), `1024–1439px` (`core` + `secondary`), and `< 1024px` (top `4` `core` columns while retaining `locked` columns) without mutating persisted `columnVisibility`.
    - Enforces a measured container-width budget (`estimateResponsiveColumnWidthPx`, `CELL_HORIZONTAL_OVERHEAD_PX = 32`, `NARROW_PRIMARY_COL_MAX_MIN_WIDTH_PX = 144`, `CONTAINER_BUDGET_BUFFER_PX = 16`, plus reserved selection/expand/actions width), progressively trimming right-to-left (`detail` -> `secondary` -> non-numeric `core` -> `core`) so `scrollWidth <= clientWidth` across `1920px`, `1440px`, `1280px` (with shell sidebar auto-collapsed at `<= 1280px`), `1024px`, and `768px` while honoring explicit `manualResponsiveShow` overrides.
- **Columns Panel (`./DataGridColumnsPanel.tsx`)**: shared between desktop Popover and mobile Bottom Sheet; supports live column search (`datagrid-columns-search`), `locked: true` `Lock` indicator with disabled toggle/drag, visibility checkboxes, HTML5 drag-and-drop + accessible Up/Down column reordering, `N hidden in this layout` counter, and `Restore default columns`.
- **Workbench Toolbar (`./DataGridToolbar.tsx`)**: single-row desktop bar (`Search`, `toolbarFilters` right-side sheet trigger, `toolbarLeading`, `Sort` popover, `Columns` popover with count badge, `toolbarTrailing`, `View options` `...` menu), `toolbarAppliedFilters` strip, in-place Bulk Action bar (`[data-testid="datagrid-bulk-bar"]`), and `< md` `View options` bottom sheet (`Sort by`, `Group by`, `Manage columns`, `Table density`, `Export results`, `Refresh`).
- **Footer (`./DataGridFooter.tsx`)**: concise `X–Y of Z` summary, `Rows per page` selector (`resolvePageSizeOptions`), and `< [1] 2 ... N >` pagination rail with active Signal-Lime edge.
- **Mobile List (`./DataGridMobileList.tsx`)**: sleek 3-line scannable cards at `< md` (`390px`) via `partitionMobileColumns` (`Line 1`: optional checkbox + 2-line wrapped primary title + `tabular-nums` metric; `Line 2`: muted subtitle + `...` menu; `Line 3`: semantic status pill + compact date/meta) guarded by `isInteractiveEventTarget` + `sanitizeHttpUrl`.

## Invariants

- **Single Canonical Table Engine**: All tabular CRUD surfaces consume `TanStackCrudTable` directly or through `GenericCrudView`.
- **React 19 Compiler & Hydration Hygiene**: Zero ref mutations during render; `resolveIntlLocale(language)` enforces Latin numerals across Arabic and English UIs.
- **Primitive Compliance & Token Hygiene (`FE-037`)**: Zero native `<button>`, `<input>`, or `<select>` elements; zero `nx-*/<alpha>` modifiers, `tr:hover` box-shadow glows, or Tailwind v4 utilities.

## Verification

- Run: `pnpm --dir SCRIPE-Frontend exec vitest run src/core/crud/table/`
- Run: `node .agents/skills/design-taste-frontend/scripts/lint.mjs SCRIPE-Frontend/src/core/crud/table --app`
- Run: `scripe arch-check --target frontend --rules FE-037,FE-034`
