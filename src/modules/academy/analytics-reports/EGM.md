# @modules/academy/analytics-reports

## Overview

Academy operational analytics and governed CSV export sub-module covering group capacity utilization, trial funnel conversion, session attendance metrics, and currency-grouped receivables snapshots.

## Interface

- **Barrel (`./index.ts`)**: `AcademyReportsView`, `useAcademyReportsViewModel`, `AnalyticsKpiCards`, `GroupCapacityTable`, `TrialFunnelCard`, `ReceivablesSnapshotCard`, `SessionMetricsCard`, `ExportDialog`, `AcademyAnalyticsRepository`, `AcademyAnalyticsService`, `IAcademyAnalyticsRepository`, `IAcademyAnalyticsService`, `ACADEMY_ANALYTICS_ENDPOINTS`, `reportsEn`, `reportsAr`
- **Endpoints (`./src/data/services/academy-analytics.endpoints.ts`)**: `OPERATIONAL_METRICS` (`${V1}/academy/analytics/operational-metrics`), `OPERATIONAL_EXPORT` (`${V1}/academy/analytics/operational-export`)

## Invariants

- **Authenticated Blob Export (Zero `window.open`)**: `AcademyAnalyticsService.downloadExport` fetches CSV exports via `IApiService.getBlob(...)` and delivers files through `downloadBlobFile` (`@modules/academy/shared`), never `window.open` with unauthenticated URLs.
- **Tenant-Scoped Metrics**: `useAcademyReportsViewModel` keys queries on `useAcademyScope()` and filter parameters (`branchId`, `programId`, `seasonId`, `fromUtc`, `toUtc`).

## Side Effects

- Queries operational analytics endpoints and downloads authenticated UTF-8 BOM CSV exports into the browser.

## Verification

- Run: `pnpm --dir SCRIPE-Frontend exec vitest run src/modules/academy/analytics-reports/`
- Run: `scripe build frontend`
