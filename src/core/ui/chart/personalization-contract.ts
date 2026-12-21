/**
 * Governed Chart Personalization & Conflict-Reconciliation Contract (`SCRIPE-1111`).
 *
 * Intentionally defines ZERO parallel settings store or localStorage schema:
 * - Shared/managed dashboard layouts reuse `useTenantOverviewViewModel` (`rowVersion`
 *   optimistic concurrency + `restoreDefaultLayout`).
 * - Personal user chart ergonomics reuse `/api/v1/account/preferences`
 *   (`SovereignAccountRepository.getPreferences` / `updatePreferences`).
 */

import type { CalendarSystem, TemporalBucket } from "./temporal-format";

export interface ChartPersonalizationSnapshot {
  readonly timeZone: string;
  readonly bucket: TemporalBucket;
  readonly calendarSystem: CalendarSystem;
  readonly fiscalStartMonth: number;
  readonly showDataTableFallback: boolean;
  readonly rowVersion: string | null;
}

export interface ChartPersonalizationConflictState {
  readonly draft: ChartPersonalizationSnapshot;
  readonly serverSnapshot: ChartPersonalizationSnapshot;
  readonly baseRowVersion: string | null;
  readonly hasConflict: true;
}

/** Detects HTTP `409` or backend `ENTITY_CONCURRENCY_CONFLICT` errors cleanly. */
export function isConcurrencyConflictError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const candidate = error as {
    status?: unknown;
    statusCode?: unknown;
    code?: unknown;
    response?: { status?: unknown; data?: { code?: unknown; errorCode?: unknown } };
  };
  if (candidate.status === 409 || candidate.statusCode === 409) return true;
  if (candidate.response?.status === 409) return true;
  const code =
    candidate.code ?? candidate.response?.data?.code ?? candidate.response?.data?.errorCode;
  return typeof code === "string" && code.toUpperCase().includes("CONCURRENCY_CONFLICT");
}

/**
 * Reconciles a `409` optimistic-concurrency conflict by preserving the user's
 * unsaved local draft verbatim while advancing `baseRowVersion` to the refreshed
 * server snapshot so a subsequent retry submits the latest concurrency token.
 */
export function reconcileChartPreferencesConflict(
  localDraft: ChartPersonalizationSnapshot,
  serverSnapshot: ChartPersonalizationSnapshot,
): ChartPersonalizationConflictState {
  return {
    draft: {
      ...localDraft,
      rowVersion: serverSnapshot.rowVersion,
    },
    serverSnapshot,
    baseRowVersion: serverSnapshot.rowVersion,
    hasConflict: true,
  };
}

/**
 * Resets personal chart overrides back to the tenant/platform managed defaults
 * while carrying the active server `rowVersion`.
 */
export function resetToManagedDefaults(
  managedDefaults: Omit<ChartPersonalizationSnapshot, "rowVersion">,
  currentRowVersion: string | null,
): ChartPersonalizationSnapshot {
  return {
    timeZone: managedDefaults.timeZone,
    bucket: managedDefaults.bucket,
    calendarSystem: managedDefaults.calendarSystem,
    fiscalStartMonth: managedDefaults.fiscalStartMonth,
    showDataTableFallback: managedDefaults.showDataTableFallback,
    rowVersion: currentRowVersion,
  };
}
