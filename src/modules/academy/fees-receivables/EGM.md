# @modules/academy/fees-receivables

## Overview

Academy Fees & Receivables read-projection sub-module displaying Finance-backed enrollment invoices, summary KPIs by currency, detail drawers, and authenticated CSV exports.

## Interface

- **Barrel (`./index.ts`)**: `AcademyFeesReceivablesView`, `useAcademyFeesReceivablesViewModel`, `AcademyFinanceRepository`, `AcademyFinanceService`, `IAcademyFinanceRepository`, `IAcademyFinanceService`, `ACADEMY_FINANCE_ENDPOINTS`, `AcademyReceivableModel`, `AcademyReceivableMapper`, `feesReceivablesEn`, `feesReceivablesAr`
- **Presentation Helpers & Components (`./src/presentation/components/`)**: `billing-status.ts` (`getBillingStatusVariant`, `resolveBillingStatusLabel`), `FeesFilterBar.tsx`, `FeesSummaryCards.tsx`, `InvoiceDetailSheet.tsx`
- **Endpoints (`./src/data/services/academy-finance.endpoints.ts`)**: `${V1}/academy/finance/fees-receivables`, `${V1}/academy/finance/fees-receivables/export`

## Invariants

- **Finance SSoT & `Issued` -> `Invoiced` Reconciliation**: `billing-status.ts` maps both `Invoiced` and legacy `Issued` to canonical `academy.feesReceivables.status.invoiced` / `"info"` badge variant and preserves unrecognized statuses verbatim instead of defaulting to `"Unbilled"`.
- **Authenticated Blob Export**: CSV export uses `IApiService.getBlob` + `downloadBlobFile` (zero `window.open`).
- **Tenant-Scoped Query Keys**: `useAcademyFeesReceivablesViewModel` keys queries on `useAcademyScope()`.

## Side Effects

- Queries `/api/v1/academy/finance/fees-receivables` and downloads authenticated CSV exports; opens `InvoiceDetailSheet` for row inspection.

## Verification

- Run: `pnpm --dir SCRIPE-Frontend exec vitest run src/modules/academy/fees-receivables/`
- Run: `scripe arch-check --target frontend`
