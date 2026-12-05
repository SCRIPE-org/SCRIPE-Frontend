# @modules/academy/enrollments

## Overview

Athlete enrollment lifecycle management sub-module covering enrollment creation, Finance handoff, activation, and withdrawal under strict PBAC and age/capacity checks.

## Interface

- **Barrel (`./index.ts`)**: `AcademyEnrollmentsView`, `useAcademyEnrollmentsViewModel`, `AcademyEnrollmentsRepository`, `AcademyEnrollmentsService`, `IAcademyEnrollmentsRepository`, `IAcademyEnrollmentsService`, `ACADEMY_ENROLLMENTS_ENDPOINTS`, domain entities (`./src/domain/entities/AcademyEnrollment.ts`)
- **Endpoints (`./src/data/services/academy-enrollments.endpoints.ts`)**: `LIST`, `GET_BY_ID`, `CREATE`, `FINANCE_HANDOFF` (`.../finance-handoff`), `ACTIVATE` (`.../activate`), `WITHDRAW` (`.../withdraw`)

## Invariants

- **Idempotent Lifecycle Transitions**: Enrollment creation, Finance handoff, activation, and withdrawal send `Idempotency-Key` headers via `AcademyEnrollmentsService`.
- **Canonical Permission & Scope Isolation**: Actions gate on `ACADEMY_PERMISSIONS.ACADEMY_ENROLLMENTS_*` and query keys isolate by `useAcademyScope()`.

## Side Effects

- Triggers Finance invoice/handoff creation and enrollment state transitions via `/api/v1/academy/enrollments/*` and invalidates enrollment/receivables caches.

## Verification

- Run: `pnpm --dir SCRIPE-Frontend exec vitest run src/modules/academy/enrollments/`
- Run: `scripe build frontend`
