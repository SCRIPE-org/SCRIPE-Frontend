# @modules/academy Blueprint

## System Overview

Sovereign Frontend Academy workspace (`@modules/academy`) implementing 14 operational sub-modules and shared domain policies under strict 5-layer SOLID MVVM (`View -> ViewModel -> IRepository -> Service -> IApiService`), bilingual EN/AR parity, and Nexus UI compliance.

## Local Interface & Invariants

- **Barrel (`./index.ts`)**: re-exports `./di`, `./shared`, `./academy-overview`, `./programs`, `./offerings`, `./seasons`, `./locations`, `./athletes`, `./trials`, `./enrollments`, `./groups`, `./fees-receivables`, `./analytics-reports`, `./setup/sports`
- **DI Locator (`./di.ts`)**: `IAcademyServiceLocator`, `useAcademyServiceLocator()` — lazy singleton container instantiating all 14 repository/service pairs (`attendanceRepository`, `sessionsRepository`, `overviewRepository`, `programsRepository`, `offeringsRepository`, `seasonsRepository`, `locationsRepository`, `athletesRepository`, `trialsRepository`, `enrollmentsRepository`, `groupsRepository`, `feesReceivablesRepository`, `analyticsRepository`, `setupSportsRepository`) via `getModuleApiService("ACADEMY")` (plus `getModuleApiService("ORGANIZATIONCORE")` for `offeringsRepository`).

## Subdirectories & System Boundaries

- **shared**: [./shared/EGM.md](./shared/EGM.md) - `AcademyWorkspaceGate`, `useAcademyScope`, `ACADEMY_PERMISSIONS`, `academy-age-policy`, `academy-capacity-policy`, `session-time`, and CWE-1236 `csv-export`.
- **academy-overview**: [./academy-overview/EGM.md](./academy-overview/EGM.md) - Command center KPIs (`AcademyOverviewView`).
- **analytics-reports**: [./analytics-reports/EGM.md](./analytics-reports/EGM.md) - Operational metrics and authenticated CSV export (`AcademyReportsView`).
- **athletes**: [./athletes/EGM.md](./athletes/EGM.md) - Athlete directory, QR pass rotation, and public `/academy/card/[token]` verification (`usePublicAthleteCardViewModel`, `AthleteCard`).
- **attendance**: [./attendance/EGM.md](./attendance/EGM.md) - Attendance queue, register, bulk marking, and audited corrections (`AttendanceQueueView`, `AttendanceRegisterView`).
- **enrollments**: [./enrollments/EGM.md](./enrollments/EGM.md) - Enrollment creation, Finance handoff, activation, and withdrawal (`AcademyEnrollmentsView`).
- **fees-receivables**: [./fees-receivables/EGM.md](./fees-receivables/EGM.md) - Finance-backed receivables projection (`AcademyFeesReceivablesView`, `billing-status.ts`).
- **groups**: [./groups/EGM.md](./groups/EGM.md) - Training groups, capacity thresholds, rosters, transfers, and coaches (`AcademyGroupsView`, `TrainingGroupDetailView`).
- **locations**: [./locations/EGM.md](./locations/EGM.md) - External training venues (`ExternalLocationsView`).
- **offerings**: [./offerings/EGM.md](./offerings/EGM.md) - Branch/season/program offerings (`ProgramOfferingsView`).
- **programs**: [./programs/EGM.md](./programs/EGM.md) - Program definitions and publishing (`AcademyProgramsView`).
- **seasons**: [./seasons/EGM.md](./seasons/EGM.md) - Academic seasons and reference years (`AcademySeasonsView`).
- **sessions**: [./sessions/EGM.md](./sessions/EGM.md) - Session scheduling, calendar/list views, and lifecycle transitions (`SessionsListView`, `SessionDetailView`).
- **setup**: [./setup/EGM.md](./setup/EGM.md) - Tenant Academy sports setup (`./setup/sports/EGM.md`).
- **trials**: [./trials/EGM.md](./trials/EGM.md) - Skill trials, rubric scoring (`TrialRubricScorer`), and decisions (`AcademyTrialsView`).

## Global Invariants

- **Strict 5-Layer MVVM (`FE-018`)**: Views never call `getModuleApiService` or `fetch` directly; all network I/O flows through `useAcademyServiceLocator()` repositories and services.
- **Tenant & Capability Isolation**: Every ViewModel scopes TanStack Query keys through `useAcademyScope()`, and protected routes wrap views in `AcademyWorkspaceGate`.
- **Table, UI & Locale Parity**: Tabular surfaces use `GenericCrudView` / `TanStackCrudTable` (`FE-019`/`FE-027`); all UI strings preserve 100% EN/AR parity and Latin numerals (`ar-EG-u-nu-latn`) without `nx-*/<alpha>` violations (`FE-037`).
- **Public Verification Isolation**: `src/app/academy/card/[token]/page.tsx` renders `usePublicAthleteCardViewModel` + `AthleteCard` via `IApiService.getPublic` with `footerTokenPreview={null}` and zero PII leakage.

## Global Side Effects

- Executes authenticated REST queries/mutations under `/api/v1/academy/*` (plus `/api/v1/Branches` and `/api/v1/sports/*`), anonymous card lookup at `/api/v1/academy/athletes/card/:token`, and authenticated Blob CSV downloads.

## System Verification

- Run: `pnpm --dir SCRIPE-Frontend exec vitest run src/modules/academy/`
- Run: `scripe validate-locales`
- Run: `scripe arch-check --target frontend`
- Run: `scripe build frontend`
