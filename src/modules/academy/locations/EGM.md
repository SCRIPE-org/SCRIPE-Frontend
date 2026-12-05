# @modules/academy/locations

## Overview

External training locations directory (`ExternalLocationsView`) managing off-venue partner pitches, pools, and branch-linked facilities via 5-layer MVVM.

## Interface

- **Barrel (`./index.ts`)**: `ExternalLocationsView`, `useExternalLocationsViewModel`, `ExternalLocationsRepository`, `ExternalLocationsService`, `IExternalLocationsRepository`, `IExternalLocationsService`, domain entity (`./src/domain/entities/ExternalLocation.ts`)
- **Endpoints (`./src/data/services/external-locations.endpoints.ts`)**: `LIST` (`${V1}/academy/locations`), `CREATE` (`${V1}/academy/locations`)

## Invariants

- **Tenant-Scoped Cache & PBAC**: `useExternalLocationsViewModel` scopes queries by `useAcademyScope()` and gates actions via `ACADEMY_PERMISSIONS.ACADEMY_LOCATIONS_*`.
- **Canonical CRUD Table**: Renders tabular lists through `GenericCrudView` / `TanStackCrudTable`.

## Side Effects

- Executes `GET`/`POST /api/v1/academy/locations` via `ExternalLocationsService` and invalidates locations TanStack Query cache.

## Verification

- Run: `pnpm --dir SCRIPE-Frontend exec vitest run src/modules/academy/locations/`
- Run: `scripe build frontend`
