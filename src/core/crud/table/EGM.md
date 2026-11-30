# @core/crud/table

## Overview
Canonical `@tanstack/react-table` + `@tanstack/react-virtual` data table engine (`TanStackCrudTable`) replacing the retired legacy `GenericTable` across `SCRIPE-Frontend`.

## Interface
- **Barrel (`./index.ts`)**: re-exports `./TanStackCrudTable`
- **Exports (`./TanStackCrudTable.tsx`)**: `TanStackCrudTable`, `TanStackCrudTableProps<TItem>`, `TanStackCrudTablePagination`

## Invariants
- **Single Canonical Table Engine**: All tabular CRUD surfaces consume `TanStackCrudTable` directly or through `GenericCrudView`; `generic-table.tsx` is permanently retired.
- **Sticky Actions & RTL Safety**: `stickyActions` defaults safely for inline-end action pinning via logical CSS (`end-0`), compatible with both LTR and RTL directions.
- **Pagination & Callback Parity**: `TanStackCrudTablePagination` supports both `totalCount`/`page` and `itemsCount`/`currentPage`/`pagesCount` shapes; selection supports both `selectedIds` and `selectedItems`.
- **Keyboard & Screen-Reader Accessibility**: Row action menus use Radix `DropdownMenu` with keyboard focus and accessible labels.

## Side Effects
- Updates local sorting, column visibility, and row-virtualization scroll state in React; triggers consumer `onPageChange`, `onPageSizeChange`, `onSortChange`, and selection callbacks.

## Verification
- Run: `pnpm --dir SCRIPE-Frontend exec vitest run src/core/crud/table/TanStackCrudTable.test.tsx src/core/crud/table/TanStackCrudTable.a11y.test.tsx`
- Run: `scripe arch-check --target frontend`
