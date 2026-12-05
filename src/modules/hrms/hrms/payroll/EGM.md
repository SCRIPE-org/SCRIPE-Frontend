# hrms/payroll Blueprint

## System Overview

Monthly/daily/hourly payroll execution workspace supporting period creation, draft run generation, recalculation, statutory insurance/tax/Martyrs-Fund breakdown (`EmployeeBreakdownDrawer`), Arabic-first printable `PayslipModal`, finalization, and payment reference capture.

## Local Contracts & Security

- `PayrollManagementView` and `EmployeeBreakdownDrawer` render on `TanStackCrudTable`, enforce `PAYROLL_CALCULATE`, `PAYROLL_APPROVE`, and mask earnings when `PAYROLL_VIEW_SENSITIVE` is absent.
- `usePayrollViewModel` resets state on tenant switch and dispatches Sileo `useEnhancedToast` feedback.
