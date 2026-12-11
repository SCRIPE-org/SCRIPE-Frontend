# @core/ui/data-exchange Blueprint

## System Overview

Canonical Nexus report export dialog, async 202 polling controller, and reusable entity data-transfer toolbar trigger under `@core/ui/data-exchange`.

## Local Interface & Invariants

- **`useReportExport` (`./useReportExport.ts`)**: dispatches `POST /api/v1/reports/generate` via `getCoreContainer().apiService.postBlobWithMeta`, handles synchronous binary downloads via `downloadBlobFile`, detects HTTP `202` JSON job queues to poll `/api/v1/data-transfer/jobs/{id}`, downloads completed artifacts via `getBlobWithMeta('/v1/reports/jobs/{id}/download')`, supports `AbortController` cancellation, and emits `useEnhancedToast()` feedback.
- **`ReportExportDialog` (`./ReportExportDialog.tsx`)**: composed strictly from `@core/ui/*` primitives with format radiogroup keyboard navigation, active security scope badge distinct from UI filter indicators, EN/AR RTL selector, optional PDF orientation selector, and live row progress UI.
- **`EntityDataTransferTrigger` (`./EntityDataTransferTrigger.tsx`)**: toolbar dropdown trigger (Export Template / Export Excel / Export CSV / Import Wizard) gated via `usePermission` with zero `@modules/*` imports (`FE-002`).

## System Verification

- Run: `pnpm --dir SCRIPE-Frontend exec vitest run src/core/ui/data-exchange/`
- Run: `scripe arch-check --target frontend`
- Run: `scripe validate-locales`
