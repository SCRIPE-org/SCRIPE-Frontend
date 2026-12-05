# @modules/academy/academy-overview

## Overview

Academy Command Center sub-module displaying operational KPIs, exception queues, and multi-entity readiness metrics via strict 5-layer MVVM.

## Interface

- **Barrel (`./index.ts`)**: `AcademyOverviewView`, `useAcademyOverviewViewModel`, `AcademyOverviewRepository`, `AcademyOverviewService`, `IAcademyOverviewRepository`, `IAcademyOverviewService`, domain entities (`./src/domain/entities/AcademyOverview.ts`)
- **Endpoint (`./src/data/services/academy-overview.endpoints.ts`)**: `ACADEMY_OVERVIEW_ENDPOINTS.GET()` -> `${V1}/academy/overview`

## Invariants

- **Strict 5-Layer MVVM**: `AcademyOverviewView` -> `useAcademyOverviewViewModel` -> `IAcademyOverviewRepository` (`useAcademyServiceLocator().overviewRepository`) -> `AcademyOverviewService` -> `IApiService`.
- **Tenant-Scoped Cache & Unclipped KPIs**: `useAcademyOverviewViewModel` keys queries on `useAcademyScope()`; `AcademyOverviewView` formats `Attendance Rate` with `dir="ltr"` Latin digits (`100.0%`) and flat-matte `StatCard` / `StatGrid` primitives without truncation at `1440px`.

## Side Effects

- Dispatches `GET /api/v1/academy/overview` via TanStack Query when authenticated with active tenant context.

## Verification

- Run: `pnpm --dir SCRIPE-Frontend exec vitest run src/modules/academy/academy-overview/`
- Run: `scripe build frontend`
