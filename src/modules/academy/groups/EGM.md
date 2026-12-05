# @modules/academy/groups

## Overview

Training groups management, group detail workspace (`TrainingGroupDetailView`), capacity badges, athlete roster assignments/transfers, and qualified coach assignments.

## Interface

- **Barrel (`./index.ts`)**: `AcademyGroupsView`, `TrainingGroupDetailView`, `useTrainingGroupsViewModel`, `useTrainingGroupDetailViewModel`, `TrainingGroupsRepository`, `TrainingGroupsService`, `ITrainingGroupsRepository`, `ITrainingGroupsService`, `TRAINING_GROUPS_ENDPOINTS`, `groupsEn`, `groupsAr`
- **Endpoints (`./src/data/services/training-groups.endpoints.ts`)**: `LIST`, `GET_BY_ID`, `CREATE`, `UPDATE`, `ARCHIVE`, `ROSTER`, `AVAILABLE_COACHES`, `ASSIGN_ATHLETE`, `REMOVE_ATHLETE`, `TRANSFER_ATHLETE`, `ASSIGN_COACH`, `REMOVE_COACH`

## Invariants

- **Capacity Policy Enforcement**: Group capacity indicators and assignment guards evaluate `evaluateGroupCapacity` (`@modules/academy/shared`: `< 90%` Active, `90..99%` NearFull, `100%` Full).
- **Idempotent Roster & Coach Mutations**: `assignAthlete`, `removeAthlete`, `transferAthlete`, and `assignCoach` transmit `Idempotency-Key` headers; all ViewModels scope queries via `useAcademyScope()`.

## Side Effects

- Executes group CRUD, roster membership, transfer, and coach assignment mutations against `/api/v1/academy/groups/*`.

## Verification

- Run: `pnpm --dir SCRIPE-Frontend exec vitest run src/modules/academy/groups/`
- Run: `scripe build frontend`
