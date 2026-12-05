# @core/crud/components

## Overview

Core CRUD workspace shell and presentation components (`GenericCrudView`, `CrudDetailDrawer`, `KpiCompactStrip`, `CrudStatusTabs`, `GenericModal`, `GenericSelect`, `GenericTreeView`, `MaskedCustomFieldCell`) orchestrating unified compact headers, collapsible KPI/Summary strips, status/saved-view tabs, responsive single-row toolbars, right-side detail inspection drawers, multi-view switching, forms, and dialogs.

## Interface & Frozen Shell Contracts

- **`./generic-crud-view.tsx`**:
  - Exports `GenericCrudView`, `resolveCrudTableId`, `KpiCompactStrip`, `CrudColumn`, `CrudConfig`, `CrudAction`, `BulkAction`, `CustomAction`, and re-exports `TanStackCrudTable`, `GenericWorkflowKanban`, `CrudStatusTabs`, `CrudDetailDrawer`, and view sections.
  - **`PageHeader` Compact Mode**: passes `compact={Boolean(config?.integratedToolbar)}` to `@core/ui/page-header` (`PageHeader` also supports `metaCollapsible` / `defaultMetaCollapsed` on ruled `meta` strips).
  - **Collapsible `Summary v` & `KpiCompactStrip`**:
    - `summaryContent` and `defaultSummaryCollapsed` render a collapsible `[data-testid="crud-summary-panel"]` or dock a compact `Summary v` toggle (`[data-testid="crud-summary-toggle"]` on desktop, `[data-testid="crud-mobile-summary-toggle"]` on `< md`) directly into `CrudStatusTabs` (`variant="underline"`) trailing actions when collapsed so Row 1 stays high above the fold.
    - `KpiCompactStrip` (`kpiStyle="compact"`, `kpiCollapsible`, `defaultKpiCollapsed`, `onKpiCollapsedChange`) maps `1..6` items via static Tailwind 3.4 `COMPACT_KPI_COLS`, enforces `min-w-0` + `truncate` cells, and defaults collapsed on `< md` via SSR-safe `[data-testid="kpi-compact-mobile-summary"]` (zero `window.innerWidth` hydration mismatch).
  - **Automatic Persistence & Server-Side Sorting**:
    - Auto-resolves `tableId` via `resolveCrudTableId({ tableId, pathname, entityName, title })` so `TanStackCrudTable` persists per-tenant/user preferences under `scripe:datagrid:v1:${tenantId}:${userId}:${tableId}`.
    - Automatically forwards `viewModel.sortBy`, `viewModel.sortDirection`, and `viewModel.handleSortChange` into `TanStackCrudTable` (`sortColumn`, `sortDirection`, `onSortChange`) unless `config.clientSideSorting === true`, enabling end-to-end server-side `?sortBy=...&sortDirection=asc|desc` sorting across CRUD views.
  - **`integratedToolbar` & `< xl` Icon-Only View Switcher**:
    - Fuses `savedViews` selector, debounced search (`config.searchConfig?.debounceMs ?? 300` + instant `X` clear), right-side `Filters` sheet hooks (`toolbarFilters`, `toolbarActiveFilterCount`, `toolbarAppliedFilters`), `toolbarContent`, Data Exchange studio actions, `Sort`/`Columns`/`View options`, and the `viewModes` switcher into `TanStackCrudTable` (`toolbarTestId="crud-integrated-toolbar"`) in Table mode or a single `min-h-[44px]` bar above non-Table views (`hideToolbar: true` forwarded to `GenericWorkflowKanban`).
    - Renders `< xl` icon-only View Switcher buttons (`hidden xl:inline` text labels with `aria-label` + `title`) so `1280px`, `1024px`, and `768px` toolbars stay single-row without wrapping, and surfaces `[data-testid="crud-mobile-view-trigger"]` on `< md` alongside underline tabs.
  - **Single Bulk-Bar Ownership (`ownsBulkBarInTable` & `enableBulkActions`)**: requires explicit `enableBulkActions: true`; filters `bulkActions` with `hasPermission`, wraps handlers in `handleBulkAction` confirmation dialogs, and delegates rendering exclusively to `TanStackCrudTable` (`[data-testid="datagrid-bulk-bar"]`) in Table mode while retaining `PageHeader` bulk actions only for non-Table view modes.
  - **Safe Row Clicks & `renderDetailDrawer`**: forwards `onRowClick` and `getRowHref` (guarded by `isInteractiveEventTarget` + `sanitizeHttpUrl`) and mounts `CrudDetailDrawer` whenever `renderDetailDrawer` is configured, keeping `selectedRowId` synchronized with the inspected item.
- **`./crud-detail-drawer.tsx`**:
  - Exports `CrudDetailDrawer`, `CrudDetailDrawerProps`, `CrudDetailDrawerAction`.
  - Renders an RTL-aware `@core/ui/sheet` (`side="end"`, `sm:max-w-lg` on desktop, full-height sheet on `< md`, `[data-testid="crud-detail-drawer"]`) with scrollable body, sticky footer `More` action dropdown (`[data-testid="crud-detail-drawer-more"]`), and primary Signal-Lime `Edit` button (`[data-testid="crud-detail-drawer-edit"]`).
- **`./crud-status-tabs.tsx`**:
  - Exports `CrudStatusTabs`, `CrudStatusTabsProps`, `CrudStatusTabItem`, `CrudStatusTabTone`, `CrudStatusTabVariant` (`"pills" | "underline"`).
  - `variant="underline"` renders a full-width `border-b border-nx-line` bar with `2px` `--nx-accent-fill` active bottom rule, unclipped horizontal scrolling on `768px`/`390px`, `resolveIntlLocale` `tabular-nums` count badges, RTL-aware roving tabindex, `trailingAction`, and `mobileTrailingAction`.
- **Supporting Components**:
  - `./generic-modal.tsx`: `GenericModal` (`Modal`, `SlideOverDrawer`, `Wizard`, `FullPage` surfaces).
  - `./generic-select.tsx` + `./select/`: `GenericSelect` (`select-option-row.tsx`, `select-panel.tsx`, `select-trigger.tsx`, `use-select-options.ts`).
  - `./generic-tree-view.tsx`: `GenericTreeView`, `GenericTreeViewProps`, `TreePermissions`.
  - `./generic-chart.tsx`, `./MaskedCustomFieldCell.tsx`.

## Invariants

- **100% `@core/ui/*` & `FE-037` Compliance**: All buttons, inputs, badges, sheets, and menus compose `@core/ui/*` primitives (zero raw HTML `<button>`, `<input>`, `<select>`), using flat-matte `--nx-*` tokens with WCAG AA contrast across Light and Dark themes.
- **PBAC, FLS & Formula Safety**: Enforces `usePermission` / `usePermissions` on actions, filters both static `columns` and dynamic `useCustomFieldColumns` via `useIsFieldRestricted(config?.resource)`, guards global keyboard shortcuts (`Ctrl/Cmd+K`, `Alt+N`, `Alt+R`) when typing or when any dialog/drawer (`activeDetailDrawerItem` or `[role="dialog"][data-state="open"]`) is open (and ignores `AltGr`), and neutralizes CSV cells via `sanitizeCsvCell`.

## Verification

- Run: `pnpm --dir SCRIPE-Frontend exec vitest run src/core/crud/`
- Run: `node .agents/skills/design-taste-frontend/scripts/lint.mjs SCRIPE-Frontend/src/core/crud/components --app`
- Run: `scripe arch-check --target frontend --rules FE-037,FE-034`
