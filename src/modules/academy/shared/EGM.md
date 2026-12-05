# @modules/academy/shared

## Overview

Shared Academy domain policies, workspace capability gates, PBAC permission constants, CWE-1236 CSV helpers, session wall-clock time helpers, and tenant-scoped query keys used across all 14 Academy sub-modules.

## Interface

- **Barrel (`./index.ts`)**: re-exports `./permission-constants`, `./academy-age-policy`, `./academy-capacity-policy`, `./session-time`, `./shared-contracts`, `./csv-export`, `./AcademyWorkspaceGate`
- **Exports**:
  - `./AcademyWorkspaceGate.tsx`: `AcademyWorkspaceGate`, `AcademyWorkspaceGateProps`
  - `./permission-constants.ts`: `ACADEMY_PERMISSIONS`, `AcademyPermissionKey`, `AcademyPermissionCode`
  - `./academy-age-policy.ts`: `exactAge`, `formatExactAge`, `competitionAge`, `getSeasonReferenceYear`, `checkGroupAgeEligibility`, `AgeEligibilityCheck`
  - `./academy-capacity-policy.ts`: `GROUP_CAPACITY_THRESHOLDS` (`NEAR_FULL_PERCENT: 90`, `FULL_PERCENT: 100`), `evaluateGroupCapacity`, `GroupCapacityStatus`, `GroupCapacityEvaluation`
  - `./session-time.ts`: `addWallClockMinutes`, `localSessionTimeToUtc`, `utcToSessionInput`, `formatSessionTime`, `sessionDateKey`, `localDateKey`, `localDateFromKey`
  - `./csv-export.ts`: `downloadBlobFile`, `downloadSanitizedCsv`
  - `./shared-contracts.ts`: `useAcademyScope`, `preferredName`, `SESSION_STATUSES`, `SESSION_LOCATION_MODES`, `TrainingSession`, `SessionRequestError`, summary interfaces (`ProgramOfferingSummary`, `AcademyEnrollmentSummary`, `AcademyProgramSummary`, `AcademySeasonSummary`, `ExternalLocationSummary`, `TrainingGroupSummary`, `AcademyOperationalMetricsSummary`, `GroupCoachSummary`)

## Invariants

- **Tenant Query Key Isolation**: All Academy ViewModels scope TanStack Query keys through `useAcademyScope()` (`[impersonatedTenantId ?? tenantId, userId]`) so tenant switching never leaks cached data.
- **Fail-Closed Workspace Gate**: `AcademyWorkspaceGate` renders `TenantContextRequiredGate` when authenticated without a tenant and `FeatureUnavailableGate` (`Academy.Enabled`) when navigation marks the route `feature_disabled`.
- **Safe CSV & Filename Downloads**: `downloadSanitizedCsv` passes every header and cell through `sanitizeCsvCell` and prepends UTF-8 BOM; `downloadBlobFile` sanitizes filenames with `sanitizeFilename` and revokes object URLs.
- **Backend Policy Parity**: `academy-age-policy.ts` and `academy-capacity-policy.ts` mirror `AcademyAgePolicy.cs` and `GroupCapacityPolicy.cs` 1:1.

## Side Effects

- `downloadBlobFile` creates temporary `URL.createObjectURL` blob anchors and triggers browser downloads.

## Verification

- Run: `pnpm --dir SCRIPE-Frontend exec vitest run src/modules/academy/shared/`
- Run: `scripe arch-check --target frontend`
