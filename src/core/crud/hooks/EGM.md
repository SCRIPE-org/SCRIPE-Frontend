# @core/crud/hooks

## Overview

Reusable MVVM CRUD state, end-to-end server-side sorting, TanStack Query/Mutation lifecycle, and localized CRUD label hooks for `GenericCrudView` and feature ViewModels.

## Interface

- **Exports**:
  - `useCrudViewModel`, `CrudViewModelOptions`, `SortDirection` (`./useCrudViewModel.ts`)
  - `useGenericQuery` (`./useGenericQuery.ts`)
  - `useGenericMutations` (`./useGenericMutations.ts`)
  - `useCrudI18n` (`./useCrudI18n.ts`)
- **Additive Server-Side Sorting (`useCrudViewModel`)**:
  - Accepts `initialSortBy?: string` and `initialSortDirection?: "asc" | "desc"` in `CrudViewModelOptions` and exposes `sortBy`, `sortDirection`, `handleSortChange(column, direction)` (resets `page` to `1`), and `clearSort()`.
  - Conditionally appends `{ sortBy, sortDirection }` to `queryParams` only once a sort is active (preserving byte-identical `{ page, pageSize, search }` requests for unsorted callers), pairing end-to-end with `GenericCrudView` -> `TanStackCrudTable` (`manualSorting: true`) and backend `[FromQuery] string? sortBy, string? sortDirection` endpoints backed by typed repository allowlists and deterministic `.ThenBy(Id)` tie-breakers.

## Invariants

- **Hydration Gate & Page Clamping**: `useCrudViewModel` gates query execution on `useAppStore((state) => state._hasHydrated)` and clamps `page` to `Math.max(1, pagesCount)` during render whenever filtering or deletion shrinks `pagesCount`.
- **Deferred Success Side Effects**: `deferSuccessEffects` holds create/update success toasts and modal auto-close until caller follow-up work (e.g., custom field persistence) calls `confirmCreateSuccess()` / `confirmUpdateSuccess()`.
- **Toast Feedback via `@core/ui`**: Mutations report feedback exclusively through `useEnhancedToast` (zero raw `alert()`).

## Side Effects

- Subscribes to TanStack Query caches, dispatches paginated/sorted CRUD API queries and mutations, and triggers toast notifications via `useEnhancedToast`.

## Verification

- Run: `pnpm --dir SCRIPE-Frontend exec vitest run src/core/crud/hooks/`
- Run: `scripe build frontend`
