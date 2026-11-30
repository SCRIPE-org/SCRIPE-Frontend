# @core/crud/hooks

## Overview
Reusable MVVM CRUD state, TanStack Query/Mutation lifecycle, and localized CRUD label hooks for `GenericCrudView` and feature ViewModels.

## Interface
- **Exports**:
  - `useCrudViewModel`, `CrudViewModelOptions`, `SortDirection` (`./useCrudViewModel.ts`)
  - `useGenericQuery` (`./useGenericQuery.ts`)
  - `useGenericMutations` (`./useGenericMutations.ts`)
  - `useCrudI18n` (`./useCrudI18n.ts`)

## Invariants
- **Hydration Gate**: `useCrudViewModel` gates query execution on `useAppStore((state) => state._hasHydrated)` so queries never fire before auth/permission state rehydrates.
- **Deferred Success Side Effects**: `deferSuccessEffects` holds create/update success toasts and modal auto-close until caller follow-up work (e.g., custom field persistence) calls `confirmCreateSuccess()` / `confirmUpdateSuccess()`.
- **Toast Feedback via `@core/ui`**: Mutations report feedback exclusively through `useEnhancedToast` (zero raw `alert()`).

## Side Effects
- Subscribes to TanStack Query caches, dispatches CRUD API mutations, and triggers toast notifications via `useEnhancedToast`.

## Verification
- Run: `pnpm --dir SCRIPE-Frontend exec vitest run src/core/crud/hooks/`
- Run: `scripe build frontend`
