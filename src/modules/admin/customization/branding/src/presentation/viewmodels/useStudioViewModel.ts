import { useState, useCallback, useLayoutEffect, useRef } from "react";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { useI18n } from "@core/providers/i18n-provider";
import { customizationContainer } from "@modules/customization/di";
import type { BrandingConfigProps } from "../../domain/entities/BrandingConfig";
import {
  type StudioDraftProps as StudioDraft,
  DEFAULT_DRAFT,
  type DeviceSize,
  type StudioPanel,
  type AuthPageId,
} from "../../domain/entities/StudioDraft";
import { buildDraftFromBranding } from "./readStudioDraft";
import { serializeStudioDraft } from "./serializeStudioDraft";
import { previewStudioTheme } from "./previewStudioTheme";
import { useStudioDraftEdits } from "./useStudioDraftEdits";
import { useStudioTheme } from "./useStudioTheme";
export { THEME_ENTITY_TYPE_KEY } from "./useStudioTheme";
function studioBrandingKey(tenantId?: string) {
  return tenantId
    ? (["studio-branding", "tenant", tenantId] as const)
    : (["studio-branding", "self"] as const);
}

export interface StudioViewModelOptions {
  /** Encrypted tenant ID for drilldown mode (super admin customizing a specific tenant) */
  targetTenantId?: string;
  /** Tenant name for drilldown banner */
  targetTenantName?: string;
}
/**
 * React hook/ViewModel orchestrating state and data flows for studio view model.
 * Manages TanStack Query hooks, query cache keys, and repository fetch requests.
 */
export function useStudioViewModel(options?: StudioViewModelOptions) {
  const { t } = useI18n();
  const { success: toastSuccess, error: toastError } = useEnhancedToast();
  const queryClient = useQueryClient();
  const repository = customizationContainer.customizationRepository;

  const targetTenantId = options?.targetTenantId || undefined;

  const fetchStudioBranding = useCallback(async (): Promise<BrandingConfigProps | null> => {
    try {
      if (targetTenantId) {
        // Drilldown mode: fetch via repository
        const entity = await repository.getTenantBrandingById(targetTenantId);
        return entity.toProps();
      }
      // My tenant mode via repository
      const entity = await repository.getMyBranding();
      return entity.toProps();
    } catch {
      return null;
    }
  }, [repository, targetTenantId]);

  const brandingQuery = useQuery<BrandingConfigProps | null>({
    queryKey: studioBrandingKey(targetTenantId),
    queryFn: fetchStudioBranding,
    staleTime: 30_000,
  });

  const branding = brandingQuery.data;

  // Mode is backend-driven: "my" | "system" | "tenant"
  const mode: "my" | "system" | "tenant" = targetTenantId
    ? "tenant"
    : branding?.mode === "system"
      ? "system"
      : "my";

  const {
    draft,
    setDraft,
    dirtyRevision,
    setDirtyRevision,
    updateDraft,
    batchUpdateDraft,
    getPageOverride,
    setPageOverride,
    addBlock,
    removeBlock,
    moveBlock,
    updateBlock,
  } = useStudioDraftEdits();
  const isDirty = dirtyRevision !== null;
  const {
    saveTheme,
    isSavingTheme,
    themeCustomFieldsQuery,
    themeCustomFieldValues,
    setThemeCustomFieldValues,
    updateThemeCustomFieldValue,
  } = useStudioTheme();
  const [draftBaseVersion, setDraftBaseVersion] = useState<number | null>(null);
  const [draftRefreshError, setDraftRefreshError] = useState<string | null>(null);
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const [deviceSize, setDeviceSize] = useState<DeviceSize>("desktop");
  const [activePanel, setActivePanel] = useState<StudioPanel>("layout");
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);
  const [activeAuthPage, setActiveAuthPage] = useState<AuthPageId>("login");

  const [savedDraft, setSavedDraft] = useState<StudioDraft | null>(null);
  const isPreviewingTheme = savedDraft !== null;
  const [draftScope, setDraftScope] = useState({ targetTenantId });
  const activeScope = useRef<typeof draftScope | null>(draftScope);
  useLayoutEffect(() => {
    activeScope.current = draftScope;
    return () => {
      activeScope.current = null;
    };
  }, [draftScope]);
  const [prevBranding, setPrevBranding] = useState<typeof branding>(undefined);
  if (draftScope.targetTenantId !== targetTenantId) {
    setDraftScope({ targetTenantId });
    setDraft(DEFAULT_DRAFT);
    setDraftBaseVersion(null);
    setDraftRefreshError(null);
    setDirtyRevision(null);
    setLastSavedAt(null);
    setShowDiscardConfirm(false);
    setSavedDraft(null);
    setThemeCustomFieldValues({});
    setPrevBranding(undefined);
  } else if (branding !== prevBranding) {
    setPrevBranding(branding);
    // Do not overwrite unsaved Studio edits or their base version on a background/reconnect refetch
    if (branding && !isDirty && !isPreviewingTheme) {
      try {
        const newDraft = buildDraftFromBranding(branding, true);
        setDraft(newDraft);
        setDraftBaseVersion(branding.settingsVersion ?? 0);
      } catch {
        /* Keep the last valid draft when stored JSON cannot be decoded. */
      }
    }
  }

  const buildDraftJson = useCallback(() => serializeStudioDraft(draft), [draft]);
  const slotConfig = draft.slotConfig;

  const buildSlotConfigJson = useCallback((): string => {
    return JSON.stringify(slotConfig);
  }, [slotConfig]);

  // Unsolicited 5-second background auto-PUT is disabled (SCRIPE-805 / F-STU-002):
  // draft edits stay in memory until the admin explicitly clicks Save Draft or Publish.

  function acceptMutationResult() {
    if (activeScope.current === draftScope) return true;
    queryClient.invalidateQueries({ queryKey: studioBrandingKey(targetTenantId) });
    return false;
  }
  function invalidateBranding() {
    queryClient.removeQueries({ queryKey: ["tenantSettings"], type: "inactive" });
    queryClient.invalidateQueries({ queryKey: ["tenantSettings"] });
    queryClient.invalidateQueries({ queryKey: ["studio-branding"] });
    queryClient.invalidateQueries({ queryKey: ["customization"] });
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("tenant-branding-refresh"));
    }
  }
  const publishMutation = useMutation({
    mutationKey: [...studioBrandingKey(targetTenantId), "publish"],
    mutationFn: async ({
      snapshot,
      expectedVersion,
    }: {
      snapshot: StudioDraft;
      expectedVersion: number;
      revision: number | null;
    }) => {
      const draftJson = serializeStudioDraft(snapshot);
      const draftDashboardThemeJson = JSON.stringify(snapshot.dashboardSettings);
      if (targetTenantId) {
        // For drilldown, we write directly to live fields since there's no publish endpoint per-tenant
        await repository.updateTenantSettingsById(targetTenantId, {
          draftBrandingJson: draftJson,
          loginBrandingJson: draftJson, // Publish = copy draft to live
          dashboardThemeJson: draftDashboardThemeJson, // Also write to live
          draftDashboardThemeJson: "", // Explicitly clear the saved dashboard draft.
        });
      } else {
        await repository.updateMySettings({
          draftBrandingJson: draftJson,
          draftDashboardThemeJson,
        });
        await repository.publishBranding(expectedVersion);
      }
    },
    onSuccess: (_, { revision }) => {
      if (!acceptMutationResult()) return;
      toastSuccess({ title: t("studio.publishSuccess") });
      setDirtyRevision((current) => (current === revision ? null : current));
      setDraftBaseVersion((prev) => (prev !== null ? prev + 1 : null));
      setLastSavedAt(new Date());
      invalidateBranding();
    },
    onError: (error: Error) => {
      if (activeScope.current !== draftScope) return;
      const status = (error as { status?: number })?.status;
      const isConflict =
        status === 409 || error.message?.includes("409") || /conflict/i.test(error.message ?? "");
      toastError({
        title: isConflict ? t("studio.versionConflict") : t("studio.publishFailed"),
        description: error.message,
      });
    },
  });

  const saveDraftMutation = useMutation({
    mutationKey: [...studioBrandingKey(targetTenantId), "saveDraft"],
    mutationFn: async (snapshot: StudioDraft) => {
      const payload = {
        draftBrandingJson: serializeStudioDraft(snapshot),
        draftDashboardThemeJson: JSON.stringify(snapshot.dashboardSettings),
      };
      if (targetTenantId) await repository.updateTenantSettingsById(targetTenantId, payload);
      else await repository.updateMySettings(payload);
    },
    onSuccess: () => {
      if (!acceptMutationResult()) return;
      toastSuccess({ title: t("studio.draftSaved") });
      setLastSavedAt(new Date());
    },
    onError: (error: Error) => {
      if (activeScope.current !== draftScope) return;
      toastError({
        title: t("studio.draftSaveFailed"),
        description: error.message,
      });
    },
  });

  const discardMutation = useMutation({
    mutationKey: [...studioBrandingKey(targetTenantId), "discard"],
    // The account endpoint has no tenant parameter. Tenant settings treat null as unchanged and empty JSON fields as clear.
    mutationFn: () =>
      targetTenantId
        ? repository.updateTenantSettingsById(targetTenantId, {
            draftBrandingJson: "",
            draftDashboardThemeJson: "",
          })
        : repository.discardDraft(),
    onSuccess: () => {
      if (!acceptMutationResult()) return;
      toastSuccess({ title: t("studio.discardSuccess") });
      setDirtyRevision(null);
      setShowDiscardConfirm(false);
      setSavedDraft(null);
      // Restore to currently published design (all fields, not just a few)
      if (branding) {
        try {
          const restored = buildDraftFromBranding(branding, false); // false = use live only, skip draft
          setDraft(restored);
          setDraftBaseVersion(branding.settingsVersion ?? 0);
        } catch {
          setDraft(DEFAULT_DRAFT);
        }
      } else {
        setDraft(DEFAULT_DRAFT);
      }
      invalidateBranding();
    },
    onError: (error: Error) => {
      if (activeScope.current !== draftScope) return;
      setShowDiscardConfirm(false);
      toastError({
        title: t("studio.discardFailed"),
        description: error.message,
      });
    },
  });

  // Confirmation handlers for discard
  const requestDiscard = useCallback(() => setShowDiscardConfirm(true), []);
  const cancelDiscard = useCallback(() => setShowDiscardConfirm(false), []);
  const confirmDiscard = useCallback(() => discardMutation.mutate(), [discardMutation]);

  const previewTheme = useCallback(
    (themeDataJson: string) => {
      try {
        const preview = previewStudioTheme(draft, themeDataJson);
        setSavedDraft((previous) => previous ?? draft);
        setDraft(preview);
      } catch {
        /* A rejected preview must leave the restore point untouched. */
      }
    },
    [draft, setDraft],
  );
  const exitThemePreview = useCallback(() => {
    if (savedDraft) setDraft(savedDraft);
    setSavedDraft(null);
  }, [savedDraft, setDraft]);

  const resetMutation = useMutation({
    mutationKey: [...studioBrandingKey(targetTenantId), "reset"],
    mutationFn: async (resetType: "Published" | "GlobalDefault" | "FactoryDefault") => {
      await repository.resetBranding(resetType);
    },
    onSuccess: () => {
      if (!acceptMutationResult()) return;
      toastSuccess({ title: t("studio.resetSuccess") });
      setDirtyRevision(null);
      setSavedDraft(null);
      invalidateBranding();
    },
    onError: (error: Error) => {
      if (activeScope.current !== draftScope) return;
      toastError({ title: t("studio.resetFailed"), description: error.message });
    },
  });

  const refreshDraft = useCallback(async (): Promise<boolean> => {
    const queryKey = studioBrandingKey(targetTenantId);
    let fresh: BrandingConfigProps | null = null;
    try {
      await queryClient.invalidateQueries({ queryKey: ["studio-branding"] });
      const state = queryClient.getQueryState(queryKey);
      fresh =
        state && !state.isInvalidated
          ? (queryClient.getQueryData<BrandingConfigProps | null>(queryKey) ?? null)
          : await queryClient.fetchQuery<BrandingConfigProps | null>({
              queryKey,
              queryFn: fetchStudioBranding,
              staleTime: 0,
            });
    } catch {
      fresh = null;
    }

    if (activeScope.current !== draftScope) return false;
    if (!fresh) {
      const message = t("studio.refreshFailed");
      setDraftRefreshError(message);
      toastError({ title: message });
      return false;
    }

    try {
      const nextDraft = buildDraftFromBranding(fresh, true);
      setDraft(nextDraft);
      setDraftBaseVersion(fresh.settingsVersion ?? 0);
      setDirtyRevision(null);
      setPrevBranding(fresh);
      setDraftRefreshError(null);
    } catch (err) {
      const message = t("studio.refreshFailed");
      setDraftRefreshError(message);
      toastError({
        title: message,
        description: err instanceof Error ? err.message : undefined,
      });
      return false;
    }

    queryClient.removeQueries({ queryKey: ["tenantSettings"], type: "inactive" });
    await queryClient.invalidateQueries({ queryKey: ["tenantSettings"] });
    if (activeScope.current !== draftScope) return false;
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("tenant-branding-refresh"));
    }
    setSavedDraft(null);
    return true;
  }, [
    queryClient,
    targetTenantId,
    draftScope,
    fetchStudioBranding,
    toastError,
    t,
    setDraft,
    setDirtyRevision,
  ]);

  return {
    t,
    // Draft state
    draft,
    isDirty,
    lastSavedAt,
    updateDraft,
    batchUpdateDraft,
    buildDraftJson,
    buildSlotConfigJson,
    // Slots
    addBlock,
    removeBlock,
    moveBlock,
    updateBlock,
    // Device
    deviceSize,
    setDeviceSize,
    // Panels
    activePanel,
    setActivePanel,
    // Multi-page branding
    activeAuthPage,
    setActiveAuthPage,
    getPageOverride,
    setPageOverride,
    // Actions
    publish: () =>
      publishMutation.mutate({
        snapshot: draft,
        expectedVersion: draftBaseVersion ?? branding?.settingsVersion ?? 0,
        revision: dirtyRevision,
      }),
    isPublishing: publishMutation.isPending,
    saveDraft: () => saveDraftMutation.mutate(draft),
    isSavingDraft: saveDraftMutation.isPending,
    saveTheme,
    isSavingTheme,
    // Save Theme: Custom Fields
    themeCustomFieldConfigs: themeCustomFieldsQuery.fieldConfigs,
    themeCustomFieldsLoading: themeCustomFieldsQuery.isLoading,
    themeCustomFieldValues,
    updateThemeCustomFieldValue,
    refetchThemeCustomFields: themeCustomFieldsQuery.refetch,
    discard: requestDiscard,
    confirmDiscard,
    cancelDiscard,
    showDiscardConfirm,
    isDiscarding: discardMutation.isPending,
    // Theme Preview
    previewTheme,
    exitThemePreview,
    isPreviewingTheme,
    // Reset Branding
    resetBranding: (type: "Published" | "GlobalDefault" | "FactoryDefault") => {
      if (!targetTenantId) resetMutation.mutate(type);
    },
    isResetting: resetMutation.isPending,
    // Refresh
    refreshDraft,
    draftRefreshError,
    // Loading & context
    isLoading: brandingQuery.isLoading,
    isTenantContext: true, // Backend always returns data (system defaults for system admin)
    // Drilldown metadata
    mode,
    targetTenantId,
    targetTenantName: options?.targetTenantName,
  };
}
