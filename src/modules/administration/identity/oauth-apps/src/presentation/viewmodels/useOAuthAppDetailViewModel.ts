// FILE-EXCEPTION: file length
/**
 * OAuth App Detail ViewModel
 *
 * Manages form state for creating/editing a single OAuth Application.
 * Handles fetch-by-ID, save (create/update), regenerate secret, and delete.
 */
"use client";

import { useOAuthCredential } from "./useOAuthCredential";
import { useState, useCallback, useMemo } from "react";
import { useRouter } from "@core/routing/navigation";
import { identityContainer } from "@modules/identity/di";
import { useI18n } from "@core/providers/i18n-provider";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useModuleQueryScope } from "@core/cache";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { oauthAppKeys } from "./useOAuthAppsViewModel";

function isSudoCancelledError(error: unknown): boolean {
  return (
    error instanceof Error &&
    /sudo verification was cancelled|sudo session (locked|reset)/i.test(error.message)
  );
}

// ─── Form State ──────────────────────────────────────────────────
/**
 * Interface defining property specifications, keys types, and structural contract rules for o auth app form state.
 */
export interface OAuthAppFormState {
  // General
  displayName: string;
  description: string;
  clientType: string;
  isActive: boolean;
  protocol: string; // Add protocol choice

  // Endpoints
  redirectUris: string[];
  postLogoutRedirectUris: string[];

  // Scopes & Grants
  allowedScopes: string;
  allowedGrantTypes: string;

  // Security
  requirePkce: boolean;
  requireConsent: boolean;

  // Token Configuration
  accessTokenLifetimeMinutes: number;
  refreshTokenLifetimeDays: number;

  // Branding
  logoUri: string;

  // SAML Configuration (Optional)
  samlAcsUrl?: string;
  samlSpEntityId?: string;
  samlSpCertificate?: string;
}

const DEFAULT_STATE: OAuthAppFormState = {
  displayName: "",
  description: "",
  clientType: "confidential",
  isActive: true,
  protocol: "oidc",
  redirectUris: [""],
  postLogoutRedirectUris: [],
  allowedScopes: "openid profile email roles",
  allowedGrantTypes: "authorization_code",
  requirePkce: true,
  requireConsent: true,
  accessTokenLifetimeMinutes: 60,
  refreshTokenLifetimeDays: 14,
  logoUri: "",
  samlAcsUrl: "",
  samlSpEntityId: "",
  samlSpCertificate: "",
};

// ─── Hook ─────────────────────────────────────────────────────────
/**
 * React hook/ViewModel orchestrating state and data flows for o auth app detail view model.
 * Manages TanStack Query hooks, query cache keys, and repository fetch requests.
 */
export function useOAuthAppDetailViewModel(appId?: string) {
  const { oauthAppRepository } = identityContainer;
  const { t } = useI18n();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { tenantScope, isScopeReady } = useModuleQueryScope();
  const { success, error: toastError } = useEnhancedToast();

  const isCreateMode = !appId;

  const [form, setForm] = useState<OAuthAppFormState>(DEFAULT_STATE);
  const [isDirty, setIsDirty] = useState(false);

  const credential = useOAuthCredential(appId, () => {
    void queryClient.invalidateQueries({ queryKey: oauthAppKeys.all });
  });

  // ─── Fetch existing app ───────────────────────
  const {
    data: app,
    isLoading,
    error: fetchError,
  } = useQuery({
    queryKey: [...oauthAppKeys.detail(appId ?? ""), tenantScope],
    queryFn: () => oauthAppRepository.getById(appId!),
    enabled: Boolean(appId) && isScopeReady,
  });

  // Populate form when app data arrives (render-time state-sync)
  const [prevApp, setPrevApp] = useState(app);
  if (app && app !== prevApp) {
    setPrevApp(app);
    setForm({
      displayName: app.displayName,
      description: app.description ?? "",
      clientType: app.clientType,
      isActive: app.isActive,
      protocol: app.protocol || "oidc",
      redirectUris: app.redirectUris.length > 0 ? app.redirectUris : [""],
      postLogoutRedirectUris: app.postLogoutRedirectUris,
      allowedScopes: app.allowedScopes,
      allowedGrantTypes: app.allowedGrantTypes,
      requirePkce: app.requirePkce,
      requireConsent: app.requireConsent,
      accessTokenLifetimeMinutes: app.accessTokenLifetimeMinutes,
      refreshTokenLifetimeDays: app.refreshTokenLifetimeDays,
      logoUri: app.logoUri ?? "",
      samlAcsUrl: app.samlAcsUrl ?? "",
      samlSpEntityId: app.samlSpEntityId ?? "",
      samlSpCertificate: app.samlSpCertificate ?? "",
    });
    setIsDirty(false);
  }

  // ─── Field updater ────────────────────────────
  const updateField = useCallback(
    <K extends keyof OAuthAppFormState>(field: K, value: OAuthAppFormState[K]) => {
      setForm((prev) => ({ ...prev, [field]: value }));
      setIsDirty(true);
    },
    [],
  );

  // ─── URI helpers ──────────────────────────────
  const addRedirectUri = useCallback(() => {
    setForm((prev) => ({ ...prev, redirectUris: [...prev.redirectUris, ""] }));
    setIsDirty(true);
  }, []);

  const removeRedirectUri = useCallback((index: number) => {
    setForm((prev) => ({
      ...prev,
      redirectUris: prev.redirectUris.filter((_, i) => i !== index),
    }));
    setIsDirty(true);
  }, []);

  const updateRedirectUri = useCallback((index: number, value: string) => {
    setForm((prev) => ({
      ...prev,
      redirectUris: prev.redirectUris.map((uri, i) => (i === index ? value : uri)),
    }));
    setIsDirty(true);
  }, []);

  const addPostLogoutUri = useCallback(() => {
    setForm((prev) => ({
      ...prev,
      postLogoutRedirectUris: [...prev.postLogoutRedirectUris, ""],
    }));
    setIsDirty(true);
  }, []);

  const removePostLogoutUri = useCallback((index: number) => {
    setForm((prev) => ({
      ...prev,
      postLogoutRedirectUris: prev.postLogoutRedirectUris.filter((_, i) => i !== index),
    }));
    setIsDirty(true);
  }, []);

  const updatePostLogoutUri = useCallback((index: number, value: string) => {
    setForm((prev) => ({
      ...prev,
      postLogoutRedirectUris: prev.postLogoutRedirectUris.map((uri, i) =>
        i === index ? value : uri,
      ),
    }));
    setIsDirty(true);
  }, []);

  // ─── Save (Create / Update) ──────────────────
  function save() {
    if (!isCreateMode) {
      updateMutation.mutate();
      return;
    }
    const cleanUris = form.redirectUris.filter((u) => u.trim() !== "");
    const cleanPostLogoutUris = form.postLogoutRedirectUris.filter((u) => u.trim() !== "");

    void credential.issue(
      undefined,
      () =>
        oauthAppRepository.create({
          displayName: form.displayName,
          clientType: form.clientType,
          protocol: form.protocol,
          redirectUris: cleanUris,
          postLogoutRedirectUris: cleanPostLogoutUris.length > 0 ? cleanPostLogoutUris : undefined,
          allowedScopes: form.allowedScopes || undefined,
          allowedGrantTypes: form.allowedGrantTypes || undefined,
          requireConsent: form.requireConsent,
          requirePkce: form.requirePkce,
          logoUri: form.logoUri || undefined,
          description: form.description || undefined,
          accessTokenLifetimeMinutes: form.accessTokenLifetimeMinutes,
          refreshTokenLifetimeDays: form.refreshTokenLifetimeDays,
          samlAcsUrl: form.samlAcsUrl || undefined,
          samlSpEntityId: form.samlSpEntityId || undefined,
          samlSpCertificate: form.samlSpCertificate || undefined,
        }),
      (result) => {
        if (!result.id?.trim() || !result.clientId?.trim()) return undefined;
        if (
          form.clientType === "confidential"
            ? !result.clientSecret?.trim()
            : result.clientSecret != null
        )
          return undefined;
        setIsDirty(false);
        success({ title: t("oauthApps.created"), description: t("oauthApps.createdDesc") });
        if (!result.clientSecret) {
          router.push(`/settings/oauth-apps/${result.id}`);
          return null;
        }
        return { id: result.id, clientId: result.clientId, secret: result.clientSecret };
      },
    );
  }
  const updateMutation = useMutation({
    mutationFn: async () => {
      const cleanUris = form.redirectUris.filter((u) => u.trim() !== "");
      const cleanPostLogoutUris = form.postLogoutRedirectUris.filter((u) => u.trim() !== "");

      await oauthAppRepository.update(appId!, {
        displayName: form.displayName,
        protocol: form.protocol,
        redirectUris: cleanUris,
        postLogoutRedirectUris: cleanPostLogoutUris,
        allowedScopes: form.allowedScopes || undefined,
        allowedGrantTypes: form.allowedGrantTypes || undefined,
        requireConsent: form.requireConsent,
        requirePkce: form.requirePkce,
        logoUri: form.logoUri || undefined,
        description: form.description || undefined,
        accessTokenLifetimeMinutes: form.accessTokenLifetimeMinutes,
        refreshTokenLifetimeDays: form.refreshTokenLifetimeDays,
        samlAcsUrl: form.samlAcsUrl || undefined,
        samlSpEntityId: form.samlSpEntityId || undefined,
        samlSpCertificate: form.samlSpCertificate || undefined,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: oauthAppKeys.all });
      setIsDirty(false);
      success({
        title: t("oauthApps.updated"),
        description: t("oauthApps.updatedDesc"),
      });
      queryClient.invalidateQueries({ queryKey: oauthAppKeys.detail(appId!) });
    },
    onError: (err: Error) => {
      if (isSudoCancelledError(err)) return;
      toastError({
        title: t("common.error"),
        description: err.message,
      });
    },
  });

  // ─── Delete ───────────────────────────────────
  const deleteMutation = useMutation({
    mutationFn: () => oauthAppRepository.remove(appId!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: oauthAppKeys.all });
      success({
        title: t("oauthApps.deleted"),
        description: t("oauthApps.deletedDesc"),
      });
      router.push("/settings/oauth-apps");
    },
    onError: (err: Error) => {
      if (isSudoCancelledError(err)) return;
      toastError({
        title: t("common.error"),
        description: err.message,
      });
    },
  });

  // ─── Client Type options ──────────────────────
  const clientTypeOptions = useMemo(
    () => [
      { value: "confidential", label: t("oauthApps.confidential") },
      { value: "public", label: t("oauthApps.public") },
    ],
    [t],
  );

  // ─── Standard scope/grant chip options ────────
  const standardScopes = useMemo(
    () => ["openid", "profile", "email", "address", "phone", "offline_access"],
    [],
  );

  const standardGrantTypes = useMemo(
    () => ["authorization_code", "refresh_token", "client_credentials"],
    [],
  );

  return {
    // Mode
    isCreateMode,
    isLoading,
    fetchError,
    app,

    // Form
    form,
    updateField,
    isDirty,
    clientTypeOptions,
    standardScopes,
    standardGrantTypes,

    // URI helpers
    addRedirectUri,
    removeRedirectUri,
    updateRedirectUri,
    addPostLogoutUri,
    removePostLogoutUri,
    updatePostLogoutUri,

    // Actions
    save,
    isSaving: updateMutation.isPending || (isCreateMode && !!credential.pending),
    regenerateSecret: () => {
      if (appId) credential.rotate(appId);
    },
    isRegenerating: !!credential.pending?.id,
    generatedSecret: credential.generatedSecret,
    clearGeneratedSecret: () => {
      const redirectId = credential.generatedSecret?.id;
      if (!credential.clearGeneratedSecret()) return;
      if (redirectId) {
        router.push(`/settings/oauth-apps/${redirectId}`);
      }
    },
    deleteApp: () => deleteMutation.mutate(),
    isDeleting: deleteMutation.isPending,

    // Navigation
    goBack: () => router.push("/settings/oauth-apps"),

    t,
  };
}
