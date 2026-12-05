# @modules/academy/offerings

## Overview

Program Offerings sub-module binding Academy programs, academic seasons, and branches into enrollable commercial offerings (`ProgramOfferingsView`).

## Interface

- **Barrel (`./index.ts`)**: `ProgramOfferingsView`, `useProgramOfferingsViewModel`, `ProgramOfferingsRepository`, `ProgramOfferingsService`, `IProgramOfferingsRepository`, `IProgramOfferingsService`, domain entity (`./src/domain/entities/ProgramOffering.ts`)
- **Endpoints (`./src/data/services/program-offerings.endpoints.ts`)**: `LIST` (`${V1}/academy/offerings`), `CREATE` (`${V1}/academy/offerings`), `BRANCHES` (`${V1}/Branches?pageSize=100` via `ORGANIZATIONCORE` API client)

## Invariants

- **Cross-Module Branch Read via DI**: `ProgramOfferingsService` receives both `ACADEMY` and `ORGANIZATIONCORE` `IApiService` instances from `useAcademyServiceLocator()` (`di.ts`) without violating MVVM boundaries.
- **Tenant-Scoped Query Keys**: `useProgramOfferingsViewModel` keys caches via `useAcademyScope()`.

## Side Effects

- Queries `/api/v1/academy/offerings` and `/api/v1/Branches`; creates new offerings and invalidates offerings caches.

## Verification

- Run: `pnpm --dir SCRIPE-Frontend exec vitest run src/modules/academy/offerings/`
- Run: `scripe build frontend`
