# @modules/academy/seasons

## Overview

Academic seasons management (`AcademySeasonsView`) defining season date ranges and competition reference years used by age-eligibility policies.

## Interface

- **Barrel (`./index.ts`)**: `AcademySeasonsView`, `useAcademySeasonsViewModel`, `AcademySeasonsRepository`, `AcademySeasonsService`, `IAcademySeasonsRepository`, `IAcademySeasonsService`, domain entity (`./src/domain/entities/AcademySeason.ts`)
- **Endpoints (`./src/data/services/academy-seasons.endpoints.ts`)**: `LIST` (`${V1}/academy/seasons`), `CREATE`, `UPDATE`

## Invariants

- **Reference Year Parity**: Season date spans drive `getSeasonReferenceYear` (`@modules/academy/shared`) matching backend `AcademyAgePolicy.SeasonReferenceYear`.
- **Tenant-Scoped Cache**: `useAcademySeasonsViewModel` keys queries on `useAcademyScope()`.

## Side Effects

- Executes `GET`/`POST`/`PUT /api/v1/academy/seasons*` and invalidates season caches.

## Verification

- Run: `pnpm --dir SCRIPE-Frontend exec vitest run src/modules/academy/seasons/`
- Run: `scripe build frontend`
