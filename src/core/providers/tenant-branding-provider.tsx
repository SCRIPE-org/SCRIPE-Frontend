/* eslint-disable react-hooks/exhaustive-deps */
"use client";

/**
 * TenantBrandingProvider
 *
 * After authentication, fetches the current user's tenant branding
 * via GET /tenants/my/branding and exposes it to all layout components.
 * System users (no tenant) receive null → uses platform defaults.
 */

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { TENANTS_ENDPOINTS } from "@core/config/api-endpoints";
import { getModuleApiService } from "@core/services/api-factory";
import { useResolvedFileUrl } from "@core/hooks/use-resolved-file-url";
import { BRAND } from "@core/config/branding";
import { useAppStore } from "@core/store/useAppStore";
import { STORAGE_KEYS } from "@core/config/storage-keys";
import { useTheme } from "@core/providers/theme-provider";
import { readPersonalThemeFromStorage } from "@core/common/theme-storage";
import { useI18n } from "@core/providers/i18n-provider";
import { secureTokenService } from "@core/common/secure-token-service";
import {
  registerContextTransitionCleanupCallback,
  registerSessionCleanupCallback,
} from "@core/common/session-cleanup-registry";
import {
  resolveTenantDisplayDefaults,
  resolveTenantOverridePolicy,
  type TenantDefaultLanguage,
  type TenantDefaultThemeMode,
} from "@core/common/dashboard-theme-prefs";
import {
  buildPreMfaBrandingResolveUrl,
  projectSafePublicBranding,
  resolvePreMfaBrandingLookup,
} from "./pre-mfa-branding";

// ─── Types ────────────────────────────────────────────────

export interface TenantBrandingData {
  tenantId: string;
  name: string;
  companyName: string | null;
  displayName?: string | null;
  logoUrl: string | null;
  darkLogoUrl?: string | null;
  faviconUrl: string | null;
  verifiedDomain?: string | null;
  primaryColor: string | null;
  secondaryColor: string | null;
  // Customization system (login-relevant, safe for pre-auth)
  loginBrandingJson: string | null;
  loginTextOverridesJson: string | null;
  defaultThemeMode?: TenantDefaultThemeMode | null;
  defaultLanguage?: TenantDefaultLanguage | null;
  defaultSidebarCollapsed?: boolean | null;
  allowUserPreferenceOverride?: boolean;
  allowedUserPreferencePathsJson?: string | null;
  /** Legacy read-only fallback (never written by FE). */
  dashboardThemeJson?: string | null;
  termsOfServiceUrl: string | null;
  privacyPolicyUrl: string | null;
  governedThemeMode?: "light" | "dark" | "system" | null;
  isSafeMode: boolean;
  /** Legacy read-only fallback (never written by FE). */
  allowUserThemeOverride?: boolean;
  /** Legacy read-only fallback (never written by FE). */
  allowedUserSettingsJson?: string | null;
  // Gap #10: Version for stale-cache detection
  settingsVersion: number;
}

export const DEFAULT_PLATFORM_LOGO_URL = "/brand/app-logo.svg";

export interface TenantBrandingContextValue {
  /** Display name: displayName → companyName → name → BRAND.name */
  appName: string;
  /** Legacy-compatible logo URL (retains /brand/app-logo-1024.png sentinel for frozen LegacyHubTopbar & Legacy Nexus). */
  logoUrl: string;
  /** Operational logo URL (defaults to flat vector /brand/app-logo.svg when no custom tenant logo is active). */
  vectorLogoUrl?: string;
  /** True when an active Light or Dark custom tenant logo resolved cleanly. */
  hasCustomLogo?: boolean;
  /** Resolved dark-mode logo URL when configured */
  darkLogoUrl: string | null;
  /** Favicon URL if available */
  faviconUrl: string | null;
  /** Verified custom domain if configured */
  verifiedDomain: string | null;
  /** Company name for footer/header */
  companyName: string;
  /** Primary color from tenant settings */
  primaryColor: string | null;
  /** Governed color mode projected by the backend ("light" | "dark" | "system") */
  governedThemeMode: "light" | "dark" | "system";
  /** Sanitized legal document URLs if configured */
  termsOfServiceUrl: string | null;
  privacyPolicyUrl: string | null;
  /** Whether branding has been fetched */
  isLoading: boolean;
  /** Whether user is on a tenant (vs system user) */
  isTenantContext: boolean;
  /** Typed tenant default theme mode ("light" | "dark" | "system") */
  defaultThemeMode: TenantDefaultThemeMode | null;
  /** Typed tenant default language ("en" | "ar") */
  defaultLanguage: TenantDefaultLanguage | null;
  /** Typed tenant default sidebar collapsed state */
  defaultSidebarCollapsed: boolean | null;
}

// ─── Context ──────────────────────────────────────────────

const TenantBrandingContext = createContext<TenantBrandingContextValue>({
  appName: BRAND.name,
  logoUrl: "/brand/app-logo-1024.png",
  vectorLogoUrl: DEFAULT_PLATFORM_LOGO_URL,
  hasCustomLogo: false,
  darkLogoUrl: null,
  faviconUrl: null,
  verifiedDomain: null,
  companyName: BRAND.name,
  primaryColor: null,
  governedThemeMode: "system",
  termsOfServiceUrl: null,
  privacyPolicyUrl: null,
  isLoading: true,
  isTenantContext: false,
  defaultThemeMode: null,
  defaultLanguage: null,
  defaultSidebarCollapsed: null,
});

// ─── Hook ─────────────────────────────────────────────────

export function useTenantBranding(): TenantBrandingContextValue {
  return useContext(TenantBrandingContext);
}

// ─── Provider ─────────────────────────────────────────────

interface TenantBrandingProviderProps {
  children: ReactNode;
}

export function TenantBrandingProvider({ children }: TenantBrandingProviderProps) {
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  const user = useAppStore((s) => s.user);
  const requireMfaEnrollment = useAppStore((s) => Boolean(s.requireMfaEnrollment));
  const mustChangePassword = useAppStore((s) => Boolean(s.mustChangePassword));
  const tenantCode = useAppStore((s) => s.tenantCode);
  const setSidebarOpen = useAppStore((s) => s.setSidebarOpen);
  const { setTheme, resolvedTheme } = useTheme();
  const { setLanguage } = useI18n();
  const [branding, setBranding] = useState<TenantBrandingData | null>(null);
  const [brandingSource, setBrandingSource] = useState<"none" | "pre-mfa-public" | "authenticated">(
    "none",
  );
  const [isLoading, setIsLoading] = useState(true);
  const [refreshNonce, setRefreshNonce] = useState(0);
  const generationRef = useRef(0);
  const preMfaCacheRef = useRef<Map<string, TenantBrandingData | null>>(new Map());

  useEffect(() => {
    const handleRefresh = () => {
      generationRef.current += 1;
      preMfaCacheRef.current.clear();
      setRefreshNonce((n) => n + 1);
    };
    window.addEventListener("tenant-branding-refresh", handleRefresh);
    return () => window.removeEventListener("tenant-branding-refresh", handleRefresh);
  }, []);

  useEffect(() => {
    const clearBrandingState = () => {
      generationRef.current += 1;
      preMfaCacheRef.current.clear();
      setBranding(null);
      setBrandingSource("none");
    };
    const handleContextTransition = () => {
      clearBrandingState();
      // In-place realm/permission transitions may keep username/tenantCode/hasToken
      // identical; bump refreshNonce so branding refetches under the new generation
      // while session logout stays strictly fetch-free.
      setRefreshNonce((n) => n + 1);
    };
    const unsubSession = registerSessionCleanupCallback(clearBrandingState);
    const unsubContext = registerContextTransitionCleanupCallback(handleContextTransition);
    return () => {
      unsubSession();
      unsubContext();
    };
  }, []);

  const [hasToken, setHasToken] = useState(() => secureTokenService.hasToken());

  useEffect(() => {
    const unsubscribe = secureTokenService.subscribe(() => {
      const nextHasToken = secureTokenService.hasToken();
      setHasToken(nextHasToken);
      if (!nextHasToken) {
        generationRef.current += 1;
        preMfaCacheRef.current.clear();
        setBranding(null);
        setBrandingSource("none");
      }
    });
    return unsubscribe;
  }, []);

  const username = user?.username;
  const userTenantCode = (user as { tenantCode?: string | null } | null)?.tenantCode ?? null;
  const effectiveTenantCode = userTenantCode ?? tenantCode ?? null;
  const isAuthWallGated = requireMfaEnrollment || mustChangePassword;

  useEffect(() => {
    if (!isAuthenticated || !user || !hasToken) {
      preMfaCacheRef.current.clear();
      queueMicrotask(() => {
        setBranding(null);
        setBrandingSource("none");
        if (!isAuthenticated || !user) {
          setIsLoading(false);
        }
      });
      return;
    }

    let cancelled = false;
    const requestGeneration = generationRef.current;
    const isStale = () => cancelled || generationRef.current !== requestGeneration;

    // SCRIPE-1120: While mandatory MFA enrollment (`mfa_enroll=true`) or forced password
    // change (`mcp=true`) is active, NEVER call the protected authenticated
    // `/v1/customization/branding` endpoint (which backend middleware intentionally fails
    // closed with HTTP 403). Instead, render a strictly allowlisted published-only public
    // branding projection via `/v1/customization/resolve`, or fail safely to platform BRAND
    // defaults with zero authenticated preference/storage mutations.
    if (isAuthWallGated) {
      const lookup = resolvePreMfaBrandingLookup({
        tenantCode: effectiveTenantCode,
        hostname: typeof window !== "undefined" ? window.location.hostname : null,
        search: typeof window !== "undefined" ? window.location.search : null,
      });

      if (!lookup) {
        queueMicrotask(() => {
          if (!cancelled) {
            setBranding(null);
            setBrandingSource("none");
            setIsLoading(false);
            window.dispatchEvent(new Event("tenant-branding-loaded"));
          }
        });
        return () => {
          cancelled = true;
        };
      }

      const realmScopeKey = `${username ?? "anon"}::${lookup.scopeKey}`;
      if (preMfaCacheRef.current.has(realmScopeKey)) {
        const cached = preMfaCacheRef.current.get(realmScopeKey) ?? null;
        queueMicrotask(() => {
          if (!cancelled) {
            setBranding(cached);
            setBrandingSource(cached ? "pre-mfa-public" : "none");
            setIsLoading(false);
            window.dispatchEvent(new Event("tenant-branding-loaded"));
          }
        });
        return () => {
          cancelled = true;
        };
      }

      async function fetchPreMfaPublicBranding(targetLookup: NonNullable<typeof lookup>) {
        try {
          const api = getModuleApiService("IDENTITY");
          const resolveUrl = buildPreMfaBrandingResolveUrl(targetLookup);
          const raw =
            typeof api.getPublic === "function"
              ? await api.getPublic<Record<string, unknown>>(resolveUrl)
              : await api.get<Record<string, unknown>>(resolveUrl);
          const projected = projectSafePublicBranding(raw);

          if (!isStale()) {
            preMfaCacheRef.current.set(realmScopeKey, projected);
            setBranding(projected);
            setBrandingSource(projected ? "pre-mfa-public" : "none");
          }
        } catch {
          // Unverified/unknown domain or transient error → fail safely to platform BRAND defaults
          if (!isStale()) {
            setBranding(null);
            setBrandingSource("none");
          }
        } finally {
          if (!isStale()) {
            setIsLoading(false);
            window.dispatchEvent(new Event("tenant-branding-loaded"));
          }
        }
      }

      fetchPreMfaPublicBranding(lookup);
      return () => {
        cancelled = true;
      };
    }

    async function fetchBranding() {
      try {
        const api = getModuleApiService("IDENTITY");
        const data = await api.get<TenantBrandingData>(TENANTS_ENDPOINTS.TENANTS.CURRENT_BRANDING);

        if (!isStale()) {
          if (data) {
            setBranding(data);
            setBrandingSource("authenticated");
          } else {
            setBranding(null);
            setBrandingSource("none");
          }
        }
      } catch {
        // System user or error → use platform defaults
        if (!isStale()) {
          setBranding(null);
          setBrandingSource("none");
        }
      } finally {
        if (!isStale()) {
          setIsLoading(false);
          // Signal SettingsProvider that branding fetch is done
          // (even if typed display defaults are null — SettingsProvider should finalize)
          window.dispatchEvent(new Event("tenant-branding-loaded"));
        }
      }
    }

    fetchBranding();
    return () => {
      cancelled = true;
    };
    // Depend on username, not tenantId: CURRENT_BRANDING is resolved server-side from
    // the auth token (no tenantId param sent), so this array only needs to detect
    // "different session, please refetch" -- and user.tenantId is
    // IIdEncryptionService.Encrypt(guid), a fresh ciphertext on every /auth/user/principal
    // response for the SAME tenant, which retriggers this effect on every user
    // refresh instead of settling (same bug as navigation-provider.tsx's
    // contextKey). Drill-down tenant switches are unaffected: enterTenantWorld
    // already forces a full page reload, which remounts this provider anyway.
  }, [isAuthenticated, username, hasToken, isAuthWallGated, effectiveTenantCode, refreshNonce]);

  // Build the context value with fallbacks.
  // Hooks run unconditionally regardless of `branding` — each already
  // handles empty/undefined input and resolves once branding arrives.
  const resolvedLogoUrl = useResolvedFileUrl(branding?.logoUrl);
  const resolvedDarkLogoUrl = useResolvedFileUrl(branding?.darkLogoUrl);
  const resolvedFaviconUrl = useResolvedFileUrl(branding?.faviconUrl);
  const governedDisplayName =
    branding?.displayName?.trim() ||
    branding?.companyName?.trim() ||
    branding?.name?.trim() ||
    BRAND.name;
  const appName = governedDisplayName;
  const darkLogoUrl = branding?.darkLogoUrl ? resolvedDarkLogoUrl || null : null;
  const activeRawLogo =
    resolvedTheme === "dark" && branding?.darkLogoUrl ? branding.darkLogoUrl : branding?.logoUrl;
  const activeResolvedLogo =
    resolvedTheme === "dark" && branding?.darkLogoUrl ? resolvedDarkLogoUrl : resolvedLogoUrl;
  const hasCustomLogo = Boolean(activeRawLogo && activeResolvedLogo);
  const vectorLogoUrl = hasCustomLogo ? activeResolvedLogo : DEFAULT_PLATFORM_LOGO_URL;
  const logoUrl = hasCustomLogo ? activeResolvedLogo : "/brand/app-logo-1024.png";
  const faviconUrl = branding?.faviconUrl ? resolvedFaviconUrl || null : null;
  const verifiedDomain = branding?.verifiedDomain?.trim() || null;
  const companyName = governedDisplayName;
  const primaryColor = branding?.primaryColor ?? null;
  const governedThemeMode: "light" | "dark" | "system" =
    branding?.governedThemeMode === "light" || branding?.governedThemeMode === "dark"
      ? branding.governedThemeMode
      : "system";
  const termsOfServiceUrl = branding?.termsOfServiceUrl?.trim() || null;
  const privacyPolicyUrl = branding?.privacyPolicyUrl?.trim() || null;
  const isTenantContext = branding !== null;

  // ── Gap 2: Swap browser favicon when tenant branding is available ──
  useEffect(() => {
    if (typeof document === "undefined") return;
    let link = document.querySelector("link[rel~='icon']") as HTMLLinkElement | null;
    if (!faviconUrl) {
      if (link && link.dataset.scripeTenantFavicon === "true") {
        link.href = link.dataset.scripeDefaultFavicon || "/favicon.ico";
        delete link.dataset.scripeTenantFavicon;
      }
      return;
    }
    if (!link) {
      link = document.createElement("link");
      link.rel = "icon";
      document.head.appendChild(link);
    }
    if (!link.dataset.scripeDefaultFavicon) {
      link.dataset.scripeDefaultFavicon = link.getAttribute("href") || "/favicon.ico";
    }
    link.dataset.scripeTenantFavicon = "true";
    link.href = faviconUrl;
  }, [faviconUrl]);

  // ── Gap 2b: Update document title with tenant name ──
  useEffect(() => {
    if (typeof document === "undefined" || !isTenantContext) return;
    const title = document.head.querySelector("title");
    if (!title) return;
    const original = title.textContent;
    if (original === appName || original.endsWith(` | ${appName}`)) return;
    if (original !== BRAND.name && !original.endsWith(` | ${BRAND.name}`)) return;
    const branded = original.slice(0, -BRAND.name.length) + appName;
    if (branded === original) return;
    title.textContent = branded;
    return () => {
      // Navigation or the route's localized title may have taken ownership.
      if (document.head.querySelector("title") === title && title.textContent === branded) {
        title.textContent = original;
      }
    };
  }, [appName, isTenantContext]);

  // ── Gap 3: Inject tenant primary color as CSS variable ──
  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    if (primaryColor) {
      root.style.setProperty("--tenant-primary", primaryColor);
    }
    return () => {
      root.style.removeProperty("--tenant-primary");
    };
  }, [primaryColor]);

  // ══════════════════════════════════════════════════════════
  // GLOBAL PREFS SYNC — Resolve typed tenant display defaults & override policy
  // (with read-only fallback to legacy blobs when absent), sync to localStorage,
  // and apply as defaults when no manual user override exists.
  // ══════════════════════════════════════════════════════════
  const resolvedDefaults = resolveTenantDisplayDefaults(branding);
  const resolvedPolicy = resolveTenantOverridePolicy(branding);
  const defaultThemeMode = brandingSource === "pre-mfa-public" ? null : resolvedDefaults.theme;
  const defaultLanguage = resolvedDefaults.language;
  const defaultSidebarCollapsed =
    resolvedDefaults.sidebarCollapsed !== undefined ? resolvedDefaults.sidebarCollapsed : null;
  const settingsVersion = branding?.settingsVersion;
  const legacyAppearanceKey = JSON.stringify(resolvedDefaults.legacyAppearance);
  const allowedPathsKey = JSON.stringify(resolvedPolicy.allowedPaths);
  useEffect(() => {
    // Only authenticated post-MFA branding is allowed to synchronize tenant display
    // defaults and override policy metadata into browser storage.
    if (typeof window === "undefined" || !branding || brandingSource !== "authenticated") return;

    try {
      // 1. Write basic pref keys (or clear each stale tenant key independently when unset)
      const effectiveDefaultTheme =
        defaultThemeMode ?? (governedThemeMode !== "system" ? governedThemeMode : null);
      if (effectiveDefaultTheme) {
        localStorage.setItem(STORAGE_KEYS.PREF_THEME, effectiveDefaultTheme);
      } else {
        localStorage.removeItem(STORAGE_KEYS.PREF_THEME);
      }
      if (defaultLanguage) {
        localStorage.setItem(STORAGE_KEYS.PREF_LANG, defaultLanguage);
      } else {
        localStorage.removeItem(STORAGE_KEYS.PREF_LANG);
      }
      if (defaultSidebarCollapsed !== null) {
        localStorage.setItem(STORAGE_KEYS.PREF_SIDEBAR_COLLAPSED, String(defaultSidebarCollapsed));
      } else {
        localStorage.removeItem(STORAGE_KEYS.PREF_SIDEBAR_COLLAPSED);
      }

      // 2. Write tenant defaults + override policy metadata for SettingsProvider 4-layer merge.
      const baseDefaults: Record<string, unknown> = {
        ...resolvedDefaults.legacyAppearance,
        ...(defaultThemeMode ? { theme: defaultThemeMode } : {}),
        ...(defaultLanguage ? { language: defaultLanguage } : {}),
        ...(defaultSidebarCollapsed !== null ? { sidebarCollapsed: defaultSidebarCollapsed } : {}),
      };
      const enrichedDefaults = {
        ...baseDefaults,
        _allowUserOverride: resolvedPolicy.allowUserPreferenceOverride,
        _allowedUserPaths: resolvedPolicy.allowedPaths,
        // Gap #10: Include version so SettingsProvider can detect stale user caches
        _settingsVersion: settingsVersion ?? 0,
      };
      localStorage.setItem(STORAGE_KEYS.PREF_DASHBOARD_SETTINGS, JSON.stringify(enrichedDefaults));

      // 3. Apply basic prefs as defaults ONLY when no manual override exists
      const currentTheme = readPersonalThemeFromStorage();
      if (!currentTheme && effectiveDefaultTheme) {
        setTheme(effectiveDefaultTheme);
      }

      const currentLang = localStorage.getItem(STORAGE_KEYS.LANGUAGE);
      if (!currentLang && defaultLanguage) {
        setLanguage(defaultLanguage);
      }

      try {
        const stored = localStorage.getItem("app-storage");
        const hasSidebar = stored && JSON.parse(stored).state?.sidebarOpen !== undefined;
        if (!hasSidebar && defaultSidebarCollapsed !== null) {
          setSidebarOpen(!defaultSidebarCollapsed);
        }
      } catch {
        /* ignore */
      }

      // 4. Signal SettingsProvider to re-merge with the now-populated tenant defaults & lock metadata
      window.dispatchEvent(new Event("tenant-branding-loaded"));
    } catch {
      /* invalid storage/JSON — skip */
    }
  }, [
    branding,
    brandingSource,
    defaultThemeMode,
    defaultLanguage,
    defaultSidebarCollapsed,
    legacyAppearanceKey,
    governedThemeMode,
    resolvedPolicy.allowUserPreferenceOverride,
    allowedPathsKey,
    settingsVersion,
    setTheme,
    setLanguage,
    setSidebarOpen,
  ]);

  const value: TenantBrandingContextValue = {
    appName,
    logoUrl,
    vectorLogoUrl,
    hasCustomLogo,
    darkLogoUrl,
    faviconUrl,
    verifiedDomain,
    companyName,
    primaryColor,
    governedThemeMode,
    termsOfServiceUrl,
    privacyPolicyUrl,
    isLoading,
    isTenantContext,
    defaultThemeMode,
    defaultLanguage,
    defaultSidebarCollapsed,
  };

  return <TenantBrandingContext.Provider value={value}>{children}</TenantBrandingContext.Provider>;
}
