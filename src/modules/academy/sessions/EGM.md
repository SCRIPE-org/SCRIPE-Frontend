# @modules/academy/sessions

## Overview

Training sessions scheduling, calendar/list workspace (`SessionsListView`), session detail/reschedule/lifecycle view (`SessionDetailView`), and wall-clock/IANA timezone conversion.

## Interface

- **Barrel (`./index.ts`)**: `SessionsListView`, `SessionDetailView`
- **ViewModels & Components**: `useSessionsViewModel`, `useSessionFormViewModel`, `useSessionsCopy`, `SessionFormDialog`, `SessionPrimitives`, `SessionTransitionDialog`
- **Data (`./src/data/`)**: `SessionsService`, `SessionsRepository`, `SESSIONS_ENDPOINTS` (`LIST`, `BY_ID`, `GROUP_CONTEXT`, `TRANSITION` for `"cancel" | "start" | "complete"`), `TrainingSessionDto`
- **Domain (`./src/domain/`)**: `TrainingSession`, `ISessionsRepository`, `ISessionsService`, `session-time.ts`

## Invariants

- **Idempotent Lifecycle & Concurrency**: `create`, `reschedule`, and `transition` pass `Idempotency-Key` headers and optimistic-concurrency `expectedVersion` tokens; `TrainingSession` enforces legal state transitions (`canReschedule`/`canCancel`/`canStart` on `Scheduled`, `canComplete` on `InProgress`).
- **IANA Timezone Conversion**: Wall-clock schedule inputs convert to/from UTC via `session-time.ts` (`@modules/academy/shared`).
- **Tenant-Scoped Cache**: `useSessionsViewModel` keys queries on `useAcademyScope()`.

## Side Effects

- Dispatches session CRUD and lifecycle transitions against `/api/v1/academy/sessions/*` and triggers session notifications server-side.

## Verification

- Run: `pnpm --dir SCRIPE-Frontend exec vitest run src/modules/academy/sessions/`
- Run: `scripe build frontend`
