# hrms/staff-member Blueprint

## System Overview

Employee directory and comprehensive staff profile sub-module pairing `EmployeeDirectoryView` (on `TanStackCrudTable` with server-side sort, `CellAvatar`, `CellStatusDot`, `CrudStatusTabs`, `CrudDetailDrawer`) with the modularized `EmployeeProfileView` (`profile/*` components, `LifecycleTimeline`, `CompensationTab` on `TanStackCrudTable`, `EmployeeLeavesTab` on `TanStackCrudTable`, and fail-closed `IApiService.getBlob` document downloads).

## Global Invariants

- Zero raw `<table>` elements; zero `@modules/organization-core` imports (`FE-V001 = 0`); zero raw `fetch()` calls in presentation (`FE-V015 = 0`).
- All phone, national ID, and positive monetary validations use `@core/common/egypt-validation.ts` and bilingual `staffMember.*` locales.
