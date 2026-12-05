# hrms/leaves Blueprint

## System Overview

Full leave operations suite covering Annual Leave Balances, Leave Requests, Leave Types, Public Holidays, and Utilization/Carryover/Settlement Reports across 6 `TanStackCrudTable` workbenches.

## Local Contracts & Hardening

- `LeaveService` translates between backend report DTOs (`leaveYear`/`settledDays`/`reason`, `fromDate`/`toDate` for upcoming approved leaves, `leaveTypeNameEn`/`leaveTypeNameAr` bilingual labels, and utilization summary percentages) and strongly typed FE domain entities/view models.
- `LeaveSettlementModal` enforces mandatory non-empty `Reason` paired with non-monetary remaining-day invariants.
- Permissions: Enforces `LEAVE_BALANCE_ADJUST`, `LEAVE_REQUEST_{CREATE,APPROVE,REJECT,CANCEL}`, `LEAVE_TYPE_MANAGE`, and `PUBLIC_HOLIDAY_MANAGE`.
