/* eslint-disable react-hooks/exhaustive-deps */
"use client";

/**
 * TenantBrandingProvider
 *
 * After authentication, fetches the current user's tenant branding
 * via GET /tenants/my/branding and exposes it to all layout components.
 * System admins (no tenant) receive null → uses platform defaults.
 */

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { TENANTS_ENDPOINTS } from "@core/config/api-endpoints";
import { getModuleApiService } from "@core/services/api-factory";
import { useResolvedFileUrl } from "@core/hooks/use-resolved-file-url";
import { BRAND } from "@core/config/branding";
import { useAppStore } from "@core/store/useAppStore";
import { STORAGE_KEYS } from "@core/config/storage-keys";
import { useTheme } from "@core/providers/theme-provider";
import { useI18n } from "@core/providers/i18n-provider";
import { secureTokenService } from "@core/common/secure-token-service";
import {
  registerContextTransitionCleanupCallback,
  registerSessionCleanupCallback,
} from "@core/common/session-cleanup-registry";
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
  dashboardThemeJson: string | null;
  termsOfServiceUrl: string | null;
  privacyPolicyUrl: string | null;
  governedThemeMode?: "light" | "dark" | "system" | null;
  isSafeMode: boolean;
  // M11: Admin override control — determines which settings admins can customize
  allowAdminThemeOverride: boolean;
  allowedAdminSettingsJson: string | null;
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
  /** Whether user is on a tenant (vs system admin) */
  isTenantContext: boolean;
  /** Raw DashboardThemeJson fetched from server branding endpoint */
  dashboardThemeJson?: string | null;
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
  dashboardThemeJson: null,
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
        // System admin or error → use platform defaults
        if (!isStale()) {
          setBranding(null);
          setBrandingSource("none");
        }
      } finally {
        if (!isStale()) {
          setIsLoading(false);
          // Signal SettingsProvider that branding fetch is done
          // (even if dashboardThemeJson is null — SettingsProvider should finalize)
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
    // IIdEncryptionService.Encrypt(guid), a fresh ciphertext on every /auth/admin/principal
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
    const originalTitle = document.title;
    document.title = document.title.replace(BRAND.name, appName);
    return () => {
      document.title = originalTitle;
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
  // GLOBAL PREFS SYNC — Parse DashboardThemeJson, sync to localStorage,
  // and apply as defaults when no manual override exists.
  //
  // DashboardThemeJson contains two categories:
  //   1. Basic prefs: { theme, language, sidebarCollapsed }
  //   2. Dashboard appearance: { colorTheme, layoutTemplate, cardStyle, ... }
  //
  // Priority (4-layer merge per analysis Section 9):
  //   Layer 1: Platform defaults (hardcoded defaultSettings)
  //   Layer 3: Tenant defaults (DashboardThemeJson → scr_pref_dashboard_settings)
  //   Layer 4: Admin overrides (localStorage dashboard-settings)
  // ══════════════════════════════════════════════════════════
  const dashboardThemeJson = branding?.dashboardThemeJson;
  const allowAdminThemeOverride = branding?.allowAdminThemeOverride;
  const allowedAdminSettingsJson = branding?.allowedAdminSettingsJson;
  const settingsVersion = branding?.settingsVersion;
  useEffect(() => {
    // Only authenticated post-MFA branding is allowed to synchronize dashboard theme
    // defaults and admin-override policy metadata into browser storage.
    if (typeof window === "undefined" || !branding || brandingSource !== "authenticated") return;

    try {
      let prefs: Record<string, unknown> = {};
      if (dashboardThemeJson) {
        const parsed: unknown = JSON.parse(dashboardThemeJson);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          prefs = parsed as Record<string, unknown>;
        }
      }

      // 1. Write basic pref keys (or clear stale tenant keys when refreshed JSON is null)
      const effectiveDefaultTheme =
        typeof prefs.theme === "string" && prefs.theme
          ? prefs.theme
          : governedThemeMode !== "system"
            ? governedThemeMode
            : null;
      if (effectiveDefaultTheme) {
        localStorage.setItem(STORAGE_KEYS.PREF_THEME, effectiveDefaultTheme);
      } else if (!dashboardThemeJson) {
        localStorage.removeItem(STORAGE_KEYS.PREF_THEME);
      }
      if (typeof prefs.language === "string" && prefs.language) {
        localStorage.setItem(STORAGE_KEYS.PREF_LANG, prefs.language);
      } else if (!dashboardThemeJson) {
        localStorage.removeItem(STORAGE_KEYS.PREF_LANG);
      }
      if (prefs.sidebarCollapsed !== undefined) {
        localStorage.setItem(STORAGE_KEYS.PREF_SIDEBAR_COLLAPSED, String(prefs.sidebarCollapsed));
      } else if (!dashboardThemeJson) {
        localStorage.removeItem(STORAGE_KEYS.PREF_SIDEBAR_COLLAPSED);
      }

      // 2. Write the FULL DashboardThemeJson (or empty defaults when null) + override control
      // M11: Enrich with AllowAdminThemeOverride + AllowedAdminSettingsJson so SettingsProvider
      // can enforce path-level access control during the 4-layer merge.
      const enrichedDefaults = {
        ...prefs,
        _allowAdminOverride: allowAdminThemeOverride ?? true,
        _allowedAdminPaths: allowedAdminSettingsJson ? JSON.parse(allowedAdminSettingsJson) : null,
        // Gap #10: Include version so SettingsProvider can detect stale admin caches
        _settingsVersion: settingsVersion ?? 0,
      };
      localStorage.setItem(STORAGE_KEYS.PREF_DASHBOARD_SETTINGS, JSON.stringify(enrichedDefaults));

      // 3. Apply basic prefs as defaults ONLY when no manual override exists
      const currentTheme = localStorage.getItem("theme");
      if (!currentTheme && effectiveDefaultTheme) {
        setTheme(effectiveDefaultTheme);
      }

      const currentLang = localStorage.getItem(STORAGE_KEYS.LANGUAGE);
      if (!currentLang && typeof prefs.language === "string" && prefs.language) {
        setLanguage(prefs.language as "en" | "ar");
      }

      try {
        const stored = localStorage.getItem("app-storage");
        const hasSidebar = stored && JSON.parse(stored).state?.sidebarOpen !== undefined;
        if (!hasSidebar && prefs.sidebarCollapsed !== undefined) {
          setSidebarOpen(!prefs.sidebarCollapsed);
        }
      } catch {
        /* ignore */
      }

      // 4. Signal SettingsProvider to re-merge with the now-populated tenant defaults & lock metadata
      window.dispatchEvent(new Event("tenant-branding-loaded"));
    } catch {
      /* invalid JSON — skip */
    }
  }, [
    branding,
    brandingSource,
    dashboardThemeJson,
    governedThemeMode,
    allowAdminThemeOverride,
    allowedAdminSettingsJson,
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
    dashboardThemeJson: dashboardThemeJson ?? null,
  };

  return <TenantBrandingContext.Provider value={value}>{children}</TenantBrandingContext.Provider>;
}
