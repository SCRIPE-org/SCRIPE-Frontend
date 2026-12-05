# hrms/attendance Blueprint

## System Overview

Time & attendance workspace implementing daily attendance logs, period attendance summaries, CSV preview/import validation, schedule/shift assignments, manual punches, audited punch corrections, overtime approvals, and confirmed absence recording.

## Local Boundaries & Contracts

- Views: `AttendanceWorkspaceView`, `PeriodAttendanceReportView`, `CsvImportModal` — all three tabular grids run on `TanStackCrudTable` with responsive columns and `hideToolbar` / `hidePagination`.
- ViewModel: `useAttendanceWorkspaceViewModel` (tenant-scoped via `useCurrentTenantId()` + Sileo `useEnhancedToast` feedback).
- Permissions: Enforces `ATTENDANCE_RECORD_{CREATE,UPDATE,IMPORT,CORRECT,APPROVE_OVERTIME,CONFIRM_ABSENCE}` and `SCHEDULE_ASSIGNMENT_CREATE`.
