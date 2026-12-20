# @core/crud/table

## Overview

Canonical `@tanstack/react-table` + `@tanstack/react-virtual` Responsive Data Workbench engine (`TanStackCrudTable`) and modular `V06.1 S04` subcomponents (`DataGridToolbar`, `DataGridColumnsPanel`, `DataGridFilterBuilder`, `DataGridActiveFilterChips`, `DataGridFooter`, `DataGridMobileList`, `useDataGridPreferences`, `useDataGridSavedViews`, `dataGridFlsAndExport`, `dataGridUtils`) powering all tabular CRUD and operational ledger surfaces across `SCRIPE-Frontend`.

## Interface & Frozen Contracts

- **Barrel (`./index.ts`)**: re-exports `TanStackCrudTable`, `DataGridToolbar`, `DataGridColumnsPanel`, `DataGridFilterBuilder`, `DataGridActiveFilterChips`, `DataGridFooter`, `DataGridMobileList`, `useDataGridPreferences`, `useDataGridSavedViews`, `dataGridFlsAndExport`, `dataGridUtils`, and all DataGrid contracts from `./types`.
- **Strict FLS Non-Render, Non-Search & Non-Export Guard (`./dataGridFlsAndExport.ts`)**:
  - `createDataGridFieldRestrictionChecker` unifies `useIsFieldRestricted(resource)`, explicit `restrictedFields`, `__cf__` custom-field decoding, and dotted paths (`profile.ssn`) case-insensitively (`OrdinalIgnoreCase`).
  - `filterAuthorizedDataGridColumns`, `filterAuthorizedFilterFields`, `filterAuthorizedFilterChips`, `sanitizeFilterGroupForFls`, `filterRowsByAuthorizedColumns` (preventing `Object.values(item)` unauthorized property search), and `buildAuthorizedDataGridExport` (guaranteeing restricted and `exportable === false` fields NEVER leak into CSV or TSV clipboard exports while neutralizing OWASP CWE-1236 formulas).
  - `isPresentationModeMenuAction` enforces Binding Amendment A by excluding record presentation-mode items from row ellipsis and bulk action menus.
- **Per-Tenant+User+Table Persistence (`./useDataGridPreferences.ts` & `./useDataGridSavedViews.ts`)**:
  - Preferences key: `scripe:datagrid:v1:${tenantId || "default"}:${userId || "anon"}:${tableId}` persisting `columnVisibility`, `columnOrder`, `columnSizing`, optional `columnPinning`, 3-step `density` (`"compact" | "default" | "comfortable"`), `viewMode`, and `summaryExpanded`.
  - Saved Views key: `scripe:datagrid-views:v1:${tenantId || "default"}:${userId || "anon"}:${tableId}` persisting versioned query/filter/sort/column/layout definitions ONLY — zero cached row data and strictly separated from `S05-DEC-01` personal record presentation preferences (Amendment A), pruning stale and FLS-restricted keys on load.
- **Engine (`./TanStackCrudTable.tsx` & `./types.ts`)**:
  - Single flush `[data-scripe-grid-surface]` frame supporting `DataGridColumn<TItem>` (`priority`, `align`, `numeric`, `resizable`, `minWidth`, `maxWidth`, `defaultHidden`, `locked`, `groupable`, `pin`, `fieldKey`, `exportable`, `exportAccessor`, `pinnable`), `aria-colcount`/`aria-rowcount`/`aria-rowindex`/`aria-colindex`, single-ARIA-owner `<output className="sr-only">` (`embeddedInLoadingRegion`), non-blocking 2px `datagrid-refresh-hairline` (`0` spinners, `FE-045 = 0`), container-scoped `/` & `Ctrl/Cmd+K` search shortcuts (`embedded`), and cross-browser RTL scroll shadows.
- **Columns Panel (`./DataGridColumnsPanel.tsx`)**: live column search, `locked: true` indicator, visibility checkboxes, logical start-pin toggle (`columns-panel-pin-${key}`), HTML5 drag-and-drop + Up/Down reordering, optional `draftMode` (`Apply` / `Cancel`), hidden counter, and `Restore default columns`.
- **Adaptive Toolbar, Typed Filter Builder & Bulk Scope Banner (`./DataGridToolbar.tsx`, `./DataGridFilterBuilder.tsx`, `./DataGridActiveFilterChips.tsx`)**:
  - Flat `AND / OR` typed condition builder (`DataGridFilterBuilder`), removable `--nx-accent-wash` active filter chips + `Clear all` (`DataGridActiveFilterChips`), Saved Views popover/sheet, 3-step density, `Focus Table` mode with persistent `Exit focus`, standalone `ConfirmationDialog` enforcement (`D6-04`), `"Select all matching (N)"` filtered-query bulk scope banner with automatic query-change invalidation (`G-08`), and `< md` bottom sheets with `>= 44x44px` touch floor at `<= 1180px` & coarse pointers (`./datagrid.module.css`).
- **Footer (`./DataGridFooter.tsx`) & Mobile List (`./DataGridMobileList.tsx`)**: concise `<bdi dir="ltr">` `X–Y of Z` summary, `Rows per page` selector, `< [1] 2 ... N >` pagination rail, and 3-line `< md` mobile cards.

## Invariants

- **Single Canonical Table Engine**: All tabular CRUD surfaces consume `TanStackCrudTable` directly or through `GenericCrudView`.
- **Zero Spinners (`FE-045`) & Single ARIA Owner (`F-A11Y-006`)**: Shape-matched `@core/ui/skeleton` rows for initial load and 2px `refreshHairline` for background refetches.
- **Primitive Compliance, 3-Step Density & Token Hygiene (`FE-037`)**: Zero native `<button>`, `<input>`, or `<select>` elements; zero raw prototype hex literals; Tailwind v4.3.5 `nx-*/<alpha>` is supported. Table density CSS (`src/shell/globals.css`) sets all 3 steps in `rem` (`2.25rem` / `2.75rem` / `3.25rem`, equaling `36px / 44px / 52px` at the `16px` root and scaling with `--font-size-base`) via `tr`/`td` `height` (default `"comfortable"` matching Backend `AdminPreference`). Note: `rowVirtualizer.estimateSize` currently returns fixed `36 / 44 / 52px`; matching dynamic root-font sizes is tracked as a follow-up.

## Verification

- Run: `pnpm --dir SCRIPE-Frontend exec vitest run src/core/crud/table/`
- Run: `scripe arch-check --target frontend --changed --base origin/development`
