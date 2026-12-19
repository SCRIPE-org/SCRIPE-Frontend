"use client";

/**
 * useRecordPresentationPreference — Scoped Two-Scope Preference Hook (`SCRIPE-820`).
 *
 * Enforces:
 *  - Strict `(tenantId + actorId)` scoping (re-hydrates cleanly when tenant or actor switches).
 *  - ZERO mount/hydration writes — writes happen ONLY on explicit user `applyGlobalPreferences`,
 *    `applyRegistryOverride`, or `resetOverride` invocations.
 *  - Impersonation write-guard: when `isImpersonating === true`, mutations are safely ignored so
 *    an impersonating admin never corrupts the target actor's preferences.
 *  - Live non-writing 4-tier resolution for both `view` and `edit` modes.
 */

import { useCallback, useState } from "react";
import {
  readScopedRecordPreferences,
  resetRegistryOverride,
  resolveRecordEditPresentation,
  resolveRecordViewPresentation,
  sanitizeRecordDisplayPreferences,
  updateGlobalRecordPreferences,
  updateRegistryRecordOverride,
  writeScopedRecordPreferences,
} from "./record-presentation-preferences";
import type {
  GlobalRecordDisplayPreferences,
  RecordDisplayPreferencesState,
  RecordEditMode,
  RecordExperienceCapability,
  RecordViewMode,
  RegistryRecordDisplayOverride,
  ResolvedRecordPresentation,
} from "./types";

export interface UseRecordPresentationPreferenceOptions {
  tenantId: string | null | undefined;
  actorId: string | null | undefined;
  capability: RecordExperienceCapability;
  containerWidth: number;
  isCanonicalDeepLink?: boolean;
  overlayDepth?: number;
  /** Optional server-hydrated preference snapshot from `GET /api/v1/account/preferences`. */
  remotePreferences?: RecordDisplayPreferencesState | null;
  /** Optional explicit persistence callback (e.g. `PUT /api/v1/account/preferences` with `rowVersion`). */
  onPersist?: (next: RecordDisplayPreferencesState) => void | Promise<void>;
  /** Blocks mutations during active admin impersonation (`UX-DEC-07-E`). */
  isImpersonating?: boolean;
}

export interface UseRecordPresentationPreferenceResult {
  preferences: RecordDisplayPreferencesState;
  registryOverride: RegistryRecordDisplayOverride;
  resolvedView: ResolvedRecordPresentation<RecordViewMode>;
  resolvedEdit: ResolvedRecordPresentation<RecordEditMode>;
  applyGlobalPreferences: (nextGlobal: Partial<GlobalRecordDisplayPreferences>) => Promise<boolean>;
  applyRegistryOverride: (nextOverride: Partial<RegistryRecordDisplayOverride>) => Promise<boolean>;
  resetOverride: () => Promise<boolean>;
  isImpersonating: boolean;
}

export function useRecordPresentationPreference({
  tenantId,
  actorId,
  capability,
  containerWidth,
  isCanonicalDeepLink = false,
  overlayDepth = 0,
  remotePreferences = null,
  onPersist,
  isImpersonating = false,
}: UseRecordPresentationPreferenceOptions): UseRecordPresentationPreferenceResult {
  const scopeKey = `${tenantId ?? "platform"}::${actorId ?? "anonymous"}`;

  const remoteSignature = remotePreferences ? JSON.stringify(remotePreferences) : "";
  const [scopedState, setScopedState] = useState<{
    scopeKey: string;
    remoteSignature: string;
    state: RecordDisplayPreferencesState;
  }>(() => ({
    scopeKey,
    remoteSignature,
    state: remotePreferences
      ? sanitizeRecordDisplayPreferences(remotePreferences)
      : readScopedRecordPreferences(tenantId, actorId),
  }));

  // Synchronous scope & late-arriving async remote hydration without setState-in-effect (zero mount writes)
  if (
    scopedState.scopeKey !== scopeKey ||
    (remotePreferences !== null && scopedState.remoteSignature !== remoteSignature)
  ) {
    setScopedState({
      scopeKey,
      remoteSignature,
      state: remotePreferences
        ? sanitizeRecordDisplayPreferences(remotePreferences)
        : readScopedRecordPreferences(tenantId, actorId),
    });
  }

  const preferences = scopedState.state;
  const registryOverride: RegistryRecordDisplayOverride = preferences.registries[
    capability.registryKey
  ] ?? {
    viewMode: "inherit",
    editMode: "inherit",
  };

  const commit = useCallback(
    async (next: RecordDisplayPreferencesState): Promise<boolean> => {
      if (isImpersonating) return false;
      const saved = writeScopedRecordPreferences(tenantId, actorId, next);
      setScopedState({ scopeKey, remoteSignature, state: saved });
      if (onPersist) {
        await onPersist(saved);
      }
      return true;
    },
    [isImpersonating, tenantId, actorId, scopeKey, remoteSignature, onPersist],
  );

  const applyGlobalPreferences = useCallback(
    async (nextGlobal: Partial<GlobalRecordDisplayPreferences>): Promise<boolean> => {
      const next = updateGlobalRecordPreferences(preferences, nextGlobal);
      return commit(next);
    },
    [preferences, commit],
  );

  const applyRegistryOverride = useCallback(
    async (nextOverride: Partial<RegistryRecordDisplayOverride>): Promise<boolean> => {
      const next = updateRegistryRecordOverride(preferences, capability.registryKey, nextOverride);
      return commit(next);
    },
    [preferences, capability.registryKey, commit],
  );

  const resetOverride = useCallback(async (): Promise<boolean> => {
    const next = resetRegistryOverride(preferences, capability.registryKey);
    return commit(next);
  }, [preferences, capability.registryKey, commit]);

  const resolvedView = resolveRecordViewPresentation({
    capability,
    preferences,
    containerWidth,
    isCanonicalDeepLink,
    overlayDepth,
  });

  const resolvedEdit = resolveRecordEditPresentation({
    capability,
    preferences,
    containerWidth,
    isCanonicalDeepLink,
    overlayDepth,
  });

  return {
    preferences,
    registryOverride,
    resolvedView,
    resolvedEdit,
    applyGlobalPreferences,
    applyRegistryOverride,
    resetOverride,
    isImpersonating,
  };
}
