# @modules/academy/programs

## Overview

Academy training programs catalog (`AcademyProgramsView`) defining age brackets, sport taxonomy links, skill levels, and publish lifecycle.

## Interface

- **Barrel (`./index.ts`)**: `AcademyProgramsView`, `useAcademyProgramsViewModel`, `AcademyProgramsRepository`, `AcademyProgramsService`, `IAcademyProgramsRepository`, `IAcademyProgramsService`, domain entity (`./src/domain/entities/AcademyProgram.ts`)
- **Endpoints (`./src/data/services/academy-programs.endpoints.ts`)**: `LIST`, `GET_BY_ID`, `CREATE`, `PUBLISH` (`.../publish`), `SPORTS` (`${V1}/academy/sports`)

## Invariants

- **Strict 5-Layer MVVM & Tenant Scoping**: `useAcademyProgramsViewModel` scopes caches via `useAcademyScope()` and gates actions via `ACADEMY_PERMISSIONS.ACADEMY_PROGRAMS_*`.
- **Canonical CRUD Engine**: Renders program catalogs via `GenericCrudView` / `TanStackCrudTable`.

## Side Effects

- Executes program reads, creation, and publish transitions against `/api/v1/academy/programs*`.

## Verification

- Run: `pnpm --dir SCRIPE-Frontend exec vitest run src/modules/academy/programs/`
- Run: `scripe build frontend`
