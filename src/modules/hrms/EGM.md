# HRMS Frontend Module Blueprint

## System Overview

Next.js 16 + React 19 strict 5-layer SOLID MVVM module suite (`View -> ViewModel -> Repository -> Service -> IApiService`) implementing the Unified Data Workbench (`TanStackCrudTable`, `CrudDetailDrawer`, `KpiCompactStrip`, `CrudStatusTabs`, `GenericWorkflowKanban`, `@core/ui/*`), full EN/AR RTL parity, tenant-scoped TanStack Query caches, and PBAC permission enforcement (`HRMS_PERMISSIONS`).

## Subdirectories & System Boundaries

- **overview**: [./hrms/overview/EGM.md](./hrms/overview/EGM.md) - Executive pulse KPIs, attention alerts, and `OperationalReportsModal` (`TanStackCrudTable` census + expiring contracts).
- **staff-member**: [./hrms/staff-member/EGM.md](./hrms/staff-member/EGM.md) - `EmployeeDirectoryView` (server sort + `CrudDetailDrawer`), decomposed 8-file `EmployeeProfileView`, `CompensationTab`, and fail-closed `IApiService.getBlob` document download.
- **recruitment**: [./hrms/recruitment/EGM.md](./hrms/recruitment/EGM.md) - Candidate pipeline (`TanStackCrudTable` + `GenericWorkflowKanban`), interviews, and employee conversion.
- **attendance**: [./hrms/attendance/EGM.md](./hrms/attendance/EGM.md) - Daily logs, period report, CSV preview/import, schedule assignment, overtime approval, audited corrections, and absence confirmation.
- **leaves**: [./hrms/leaves/EGM.md](./hrms/leaves/EGM.md) - 5-tab leave workbench (`Balances`, `Requests`, `Types`, `Holidays`, `Reports` carryover & mandatory-reason `LeaveSettlementModal`).
- **payroll**: [./hrms/payroll/EGM.md](./hrms/payroll/EGM.md) - Payroll period/run workbench, statutory calculations, `EmployeeBreakdownDrawer`, `PayslipModal`, and sensitive-field masking.
- **schedules & jobs**: [./hrms/schedules/EGM.md](./hrms/schedules/EGM.md), [./hrms/jobs/EGM.md](./hrms/jobs/EGM.md) - Work schedules (`WeeklySchedulePreview`), shift templates, job grades, and job positions.
- **Talent & Compliance CRUD Sub-Modules**: [./hrms/certification/EGM.md](./hrms/certification/EGM.md), [./hrms/employment-record/EGM.md](./hrms/employment-record/EGM.md), [./hrms/qualification/EGM.md](./hrms/qualification/EGM.md), [./hrms/staff-assignment/EGM.md](./hrms/staff-assignment/EGM.md), [./hrms/staff-availability/EGM.md](./hrms/staff-availability/EGM.md), [./hrms/staff-competency/EGM.md](./hrms/staff-competency/EGM.md).
- **shared**: [./hrms/shared/EGM.md](./hrms/shared/EGM.md) - `egyptValidation` delegating to `@core/common/egypt-validation.ts` and shared HRMS validation helpers.

## Global Invariants

- Zero raw `<table>` elements, zero legacy `GenericTable`, zero `nx-*/<alpha>` modifiers (`FE-037 = 0`), zero cross-module `@modules/organization-core` imports inside `hrms`, zero undefined locale keys (`scripe validate-locales`), and zero physical RTL classes in layouts/tables.
- Every ViewModel scopes queries and resets stale caches on `useCurrentTenantId()` transitions and surfaces mutations through Sileo `useEnhancedToast`.

## System Verification

- Run: `pnpm --dir SCRIPE-Frontend exec tsc --noEmit`
- Run: `scripe arch-check --target frontend`
- Run: `scripe validate-locales`
- Run: `scripe build frontend`
