"use client";

/**
 * useSyncedRecordDisplayPreferences — Core Adapter Hook (`SCRIPE-821` / `V07.1 S05`).
 *
 * Bridges `useRecordPresentationPreference` (`@core/record-experience`) with
 * `GET /api/v1/account/preferences` and `PATCH /api/v1/account/preferences/record-display`
 * without introducing any upward import from `@core/*` into `@modules/*`.
 *
 * Guarantees:
 *  - Zero writes on mount/GET hydration (`UX-DEC-07-E`).
 *  - Strict mapped-only PATCH keys matching backend `JsonUnmappedMemberHandling.Disallow`.
 *  - Safe when rendered outside `QueryClientProvider` (falls back to scoped local prefs).
 *  - Impersonation write-guard: `isImpersonating === true` returns `false` with zero HTTP calls.
 *  - On HTTP 409 Conflict, invalidates account preferences cache and surfaces a localized warning.
 */

import { useCallback, useContext, useEffect, useRef, useState } from "react";
import { QueryClientContext } from "@tanstack/react-query";
import { V1 } from "@core/config/api-endpoints/_shared";
import { useActiveTenantScopeKey } from "@core/hooks/use-active-tenant-scope";
import { useCoreImpersonation } from "@core/hooks/use-auth-bridge";
import { useI18n } from "@core/providers/i18n-provider";
import { getBaseApiService } from "@core/services/api-factory";
import { useAppStore } from "@core/store/useAppStore";
import { toast } from "@core/ui/sileo-toast";
import {
  createDefaultRecordDisplayPreferences,
  sanitizeRecordDisplayPreferences,
} from "./record-presentation-preferences";
import { useRecordPresentationPreference } from "./useRecordPresentationPreference";
import type {
  GlobalRecordDisplayPreferences,
  RecordDisplayPreferencesState,
  RecordExperienceCapability,
  RegistryRecordDisplayOverride,
} from "./types";

export const ACCOUNT_PREFERENCES_ENDPOINT = `${V1}/account/preferences`;
export const RECORD_DISPLAY_PATCH_ENDPOINT = `${V1}/account/preferences/record-display`;

export interface RecordDisplayPatchPayload {
  globalViewMode?: string | null;
  globalEditMode?: string | null;
  resetGlobal?: boolean;
  registryKey?: string | null;
  registryViewMode?: string | null;
  registryEditMode?: string | null;
  resetRegistryOverride?: boolean;
  rowVersion?: string | null;
}

interface RemoteAccountPreferencesResponse {
  recordDisplay?: unknown;
  rowVersion?: string | null;
}

function isConflictStatus(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const candidate = error as {
    status?: number;
    statusCode?: number;
    response?: { status?: number };
  };
  return (
    candidate.status === 409 || candidate.statusCode === 409 || candidate.response?.status === 409
  );
}

/** Builds a strict query key scoped by tenant + actor. */
export function buildRecordDisplayQueryKey(
  tenantScope: string,
  actorId: string | null | undefined,
) {
  return ["account", "preferences", "record-display", tenantScope, actorId ?? "anonymous"] as const;
}

export interface UseSyncedRecordDisplayPreferencesOptions {
  capability: RecordExperienceCapability;
  containerWidth: number;
  enabled?: boolean;
  isCanonicalDeepLink?: boolean;
  overlayDepth?: number;
  isImpersonatingOverride?: boolean;
}

export function useSyncedRecordDisplayPreferences({
  capability,
  containerWidth,
  enabled = true,
  isCanonicalDeepLink = false,
  overlayDepth = 0,
  isImpersonatingOverride,
}: UseSyncedRecordDisplayPreferencesOptions) {
  const { t } = useI18n();
  const queryClient = useContext(QueryClientContext);
  const tenantScope = useActiveTenantScopeKey();
  const actorId = useAppStore((s) => (s.user?.id ? String(s.user.id) : null));
  const isAuthenticated = useAppStore((s) => Boolean(s.isAuthenticated));
  const { isImpersonating: bridgeImpersonating } = useCoreImpersonation();
  const isImpersonating = isImpersonatingOverride ?? bridgeImpersonating;

  const scopeKey = `${tenantScope}::${actorId ?? "anonymous"}`;
  const activeScopeKeyRef = useRef(scopeKey);
  useEffect(() => {
    activeScopeKeyRef.current = scopeKey;
  }, [scopeKey]);

  const [remoteState, setRemoteState] = useState<{
    scopeKey: string;
    preferences: RecordDisplayPreferencesState | null;
    rowVersion: string | null;
  }>({ scopeKey: "", preferences: null, rowVersion: null });

  const queryKey = buildRecordDisplayQueryKey(tenantScope, actorId);
  const canSyncRemote = Boolean(enabled && isAuthenticated && queryClient);
  const scopedRemoteState =
    canSyncRemote && remoteState.scopeKey === scopeKey
      ? remoteState
      : { scopeKey, preferences: null, rowVersion: null };

  const fetchAuthoritativeRemote = useCallback(
    async (forceFresh: boolean): Promise<boolean> => {
      if (!canSyncRemote || !queryClient) return false;
      try {
        if (forceFresh) {
          await queryClient.invalidateQueries({ queryKey });
        }
        const res = await queryClient.fetchQuery({
          queryKey,
          queryFn: () =>
            getBaseApiService().get<RemoteAccountPreferencesResponse>(ACCOUNT_PREFERENCES_ENDPOINT),
          staleTime: forceFresh ? 0 : 60_000,
        });
        if (!res || typeof res !== "object") return false;
        if (activeScopeKeyRef.current !== scopeKey) return false;
        setRemoteState({
          scopeKey,
          preferences: sanitizeRecordDisplayPreferences(
            res.recordDisplay ?? createDefaultRecordDisplayPreferences(),
          ),
          rowVersion: typeof res.rowVersion === "string" ? res.rowVersion : null,
        });
        return true;
      } catch {
        return false;
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [canSyncRemote, queryClient, scopeKey],
  );

  // Read-only hydration on mount/scope change (zero writes on GET)
  useEffect(() => {
    if (!canSyncRemote || !queryClient) return;
    let cancelled = false;

    const load = async () => {
      try {
        const res = await queryClient.fetchQuery({
          queryKey,
          queryFn: () =>
            getBaseApiService().get<RemoteAccountPreferencesResponse>(ACCOUNT_PREFERENCES_ENDPOINT),
          staleTime: 60_000,
        });
        if (cancelled || !res || typeof res !== "object") return;
        if (activeScopeKeyRef.current !== scopeKey) return;
        setRemoteState({
          scopeKey,
          preferences: sanitizeRecordDisplayPreferences(
            res.recordDisplay ?? createDefaultRecordDisplayPreferences(),
          ),
          rowVersion: typeof res.rowVersion === "string" ? res.rowVersion : null,
        });
      } catch {
        // Non-fatal: keep scopedRemoteState empty and fall back cleanly to scoped local preferences
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canSyncRemote, tenantScope, actorId]);

  const base = useRecordPresentationPreference({
    tenantId: tenantScope,
    actorId,
    capability,
    containerWidth,
    isCanonicalDeepLink,
    overlayDepth,
    remotePreferences: scopedRemoteState.preferences,
    isImpersonating,
  });

  const patchRemote = useCallback(
    async (payload: Omit<RecordDisplayPatchPayload, "rowVersion">): Promise<boolean> => {
      if (isImpersonating) return false;
      if (!canSyncRemote || !queryClient) return true;
      const requestScopeKey = scopeKey;
      try {
        const body: RecordDisplayPatchPayload = {
          ...payload,
          ...(scopedRemoteState.rowVersion ? { rowVersion: scopedRemoteState.rowVersion } : {}),
        };
        const res = await getBaseApiService().patch<RemoteAccountPreferencesResponse | undefined>(
          RECORD_DISPLAY_PATCH_ENDPOINT,
          body,
        );
        if (activeScopeKeyRef.current !== requestScopeKey) return false;
        if (res && typeof res === "object") {
          setRemoteState({
            scopeKey: requestScopeKey,
            preferences:
              res.recordDisplay !== undefined
                ? sanitizeRecordDisplayPreferences(
                    res.recordDisplay ?? createDefaultRecordDisplayPreferences(),
                  )
                : scopedRemoteState.preferences,
            rowVersion:
              typeof res.rowVersion === "string" ? res.rowVersion : scopedRemoteState.rowVersion,
          });
        }
        await queryClient.invalidateQueries({ queryKey });
        await queryClient.invalidateQueries({ queryKey: ["sovereign-account", "preferences"] });
        return true;
      } catch (err) {
        if (activeScopeKeyRef.current !== requestScopeKey) return false;
        if (isConflictStatus(err)) {
          await queryClient.invalidateQueries({ queryKey: ["sovereign-account", "preferences"] });
          await fetchAuthoritativeRemote(true);
          toast.warning(
            t("recordExperience.conflictWarning", {
              defaultValue:
                "These display preferences were updated in another session. Please review and try again.",
            }),
          );
          return false;
        }
        toast.error(
          t("recordExperience.saveFailed", {
            defaultValue: "Could not save record display preferences.",
          }),
        );
        return false;
      }
    },
    [
      canSyncRemote,
      fetchAuthoritativeRemote,
      isImpersonating,
      queryClient,
      queryKey,
      scopeKey,
      scopedRemoteState.preferences,
      scopedRemoteState.rowVersion,
      t,
    ],
  );

  const applyGlobalPreferences = useCallback(
    async (nextGlobal: Partial<GlobalRecordDisplayPreferences>): Promise<boolean> => {
      if (isImpersonating) return false;
      const merged: GlobalRecordDisplayPreferences = {
        ...base.preferences.global,
        ...nextGlobal,
      };
      const synced = await patchRemote({
        globalViewMode: merged.viewMode,
        globalEditMode: merged.editMode,
      });
      if (!synced) return false;
      return base.applyGlobalPreferences(merged);
    },
    [base, isImpersonating, patchRemote],
  );

  const applyRegistryOverride = useCallback(
    async (nextOverride: Partial<RegistryRecordDisplayOverride>): Promise<boolean> => {
      if (isImpersonating) return false;
      const merged: RegistryRecordDisplayOverride = {
        ...base.registryOverride,
        ...nextOverride,
      };
      const synced = await patchRemote({
        registryKey: capability.registryKey,
        registryViewMode: merged.viewMode,
        registryEditMode: merged.editMode,
      });
      if (!synced) return false;
      return base.applyRegistryOverride(merged);
    },
    [base, capability.registryKey, isImpersonating, patchRemote],
  );

  const resetOverride = useCallback(async (): Promise<boolean> => {
    if (isImpersonating) return false;
    const synced = await patchRemote({
      registryKey: capability.registryKey,
      resetRegistryOverride: true,
    });
    if (!synced) return false;
    return base.resetOverride();
  }, [base, capability.registryKey, isImpersonating, patchRemote]);

  return {
    ...base,
    applyGlobalPreferences,
    applyRegistryOverride,
    resetOverride,
    rowVersion: scopedRemoteState.rowVersion,
  };
}
