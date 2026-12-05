# @modules/academy/attendance

## Overview

Session attendance queue (`AttendanceQueueView`), live attendance register (`AttendanceRegisterView`), optimistic-concurrency bulk recording, audited attendance corrections, and correction history inspection.

## Interface

- **Views (`./src/presentation/views/`)**: `AttendanceQueueView`, `AttendanceRegisterView`
- **ViewModels (`./src/presentation/viewmodels/useAttendanceViewModel.ts`)**: `useAttendanceQueue`, `useAttendanceRegister`, `useAttendanceHistory`, `attendanceFailure`
- **Components & Domain (`./src/presentation/components/`, `./src/domain/`)**: `AttendanceDialogs.tsx`, `AttendancePrimitives.tsx`, `attendance-draft.ts`, `Attendance.ts`, `IAttendanceRepository.ts`, `IAttendanceService.ts`
- **Data (`./src/data/`)**: `AttendanceService` (`/api/v1/academy/attendance`), `AttendanceRepository`, `AttendanceModel.ts`

## Invariants

- **Header-Based `Idempotency-Key`**: `AttendanceService.record` (`POST .../bulk`) and `AttendanceService.correct` (`PUT .../athletes/:athleteId`) transmit `Idempotency-Key` via HTTP headers (`{ idempotencyKey }`) without polluting request bodies.
- **Two-Gate PBAC & Concurrency Checks**: `AttendanceRegisterView` enforces `AcademyWorkspaceGate`, respects `canRecord` / `canCorrect` (`AttendanceRegister`) flags returned by the server, enforces `ATTENDANCE_BULK_LIMIT` (`200`) and `ATTENDANCE_REASON_LIMIT` (`500`), and sends `expectedSessionVersion` / `expectedVersion` for optimistic concurrency.
- **Tenant-Scoped Cache**: `useAttendanceViewModel` scopes query keys via `useAcademyScope()`.

## Side Effects

- Mutates session attendance records and correction logs via `AttendanceService` and invalidates session/attendance TanStack Query caches.

## Verification

- Run: `pnpm --dir SCRIPE-Frontend exec vitest run src/modules/academy/attendance/`
- Run: `scripe build frontend`
