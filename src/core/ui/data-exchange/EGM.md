# @core/ui/data-exchange Blueprint

## System Overview

Canonical Nexus report export dialog and async 202 polling controller under `@core/ui/data-exchange` backed by `@core/reporting` repository contracts.

## Local Interface & Invariants

- **`useReportExport` (`@core/reporting`)**: canonical reporting hook (`src/core/reporting/presentation/hooks/useReportExport.ts`) that dispatches report generation and async polling through `getCoreContainer().reportExportRepository`, handles synchronous binary downloads via `downloadBlobFile`, detects HTTP `202` JSON job queues, supports `AbortController` cancellation, and emits `useEnhancedToast()` feedback.
- **`ReportExportDialog` (`./ReportExportDialog.tsx`)**: composed strictly from `@core/ui/*` primitives with format radiogroup keyboard navigation, active security scope badge distinct from UI filter indicators, EN/AR RTL selector, optional PDF orientation selector, and live row progress UI.

## System Verification

- Run: `pnpm --dir SCRIPE-Frontend exec vitest run src/core/ui/data-exchange/`
- Run: `scripe arch-check --target frontend`
- Run: `scripe validate-locales`
