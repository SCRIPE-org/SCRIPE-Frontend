# @modules/academy/setup/sports

## Overview

Tenant Academy sports activation setup (`AcademySportsSetupView`) enabling/disabling canonical SportsCore sports and inspecting sport disciplines.

## Interface

- **Barrel (`./index.ts`)**: `AcademySportsSetupView`, `useAcademySportsSetupViewModel`, `IAcademySportsRepository`, `IAcademySportsService`, domain entity (`./src/domain/entities/AcademySetupSport.ts`)
- **Endpoints (`./src/data/services/sports.endpoints.ts`)**: `SETUP_SPORTS` (`${V1}/academy/setup/sports`), `ENABLE_SPORT`, `DISABLE_SPORT`, `DISCIPLINES` (`${V1}/sports/:sportId/disciplines`)

## Invariants

- **SportsCore Decoupling**: Discipline reads query `/api/v1/sports/:sportId/disciplines` (SportsCore) while tenant sport toggles route to `/api/v1/academy/setup/sports/*`.
- **Tenant-Scoped Cache**: `useAcademySportsSetupViewModel` scopes queries via `useAcademyScope()`.

## Side Effects

- Toggles tenant-enabled sports (`enableSport`, `disableSport`) and invalidates setup sports and Academy sports catalogs.

## Verification

- Run: `scripe arch-check --target frontend`
- Run: `scripe build frontend`
