"use client";

import React, { useEffect, useRef, useState, useSyncExternalStore } from "react";
import dynamic from "@core/routing/dynamic";
import { useRouter } from "@core/routing/navigation";
import { useTheme } from "@core/providers/theme-provider";
import {
  AlertTriangle,
  Layers,
  LayoutGrid,
  RefreshCw,
  SearchX,
  ShieldAlert,
  ShieldOff,
} from "lucide-react";
import { isCommandSearchShortcut } from "@core/common/keyboard-shortcuts";
import { SYSTEM_PERMISSIONS } from "@core/common/types/permissions";
import { TenantContextSwitcherDialog } from "@core/components/tenant-context";
import { useAdminContext } from "@core/hooks/useAdminContext";
import type { WorkspaceGroup } from "@core/navigation/domain/entities/WorkspaceGroup";
import {
  buildSearchIndex,
  filterQuickJumpItems,
  type SearchableItem,
} from "@core/navigation/search";
import { useNavigationStore } from "@core/navigation/store/useNavigationStore";
import { useI18n } from "@core/providers/i18n-provider";
import { useNavigation } from "@core/providers/navigation-provider";
import { usePermissions } from "@core/providers/permission-provider";
import { useWorkspace } from "@core/providers/workspace-provider";
import { useAppStore } from "@core/store/useAppStore";
import { Button } from "@core/ui/button";
import { EmptyState } from "@core/ui/empty-state";
import {
  WorkspaceLoaderOverlay as NexusWorkspaceLoader,
  useWorkspaceTransition,
} from "@core/ui/layout/shared";
import { LoadingRegion } from "@core/ui/loading-region";
import { startRoutingProgress } from "@core/ui/routing-progress-bar";
import { toast } from "@core/ui/sileo-toast";
import { HubTopbar } from "../components/HubTopbar";
import { HubUnlockSection } from "../components/HubUnlockSection";
import {
  HubFavoritesBar,
  HubFilterBar,
  HubLoadingSkeleton,
  HubRecentWorkspaces,
  HubWorkspaceCard,
  mergeAuthorizedHubRecents,
  readScopedHubRecents,
  recordScopedHubRecent,
  type HubCategoryFilter,
} from "../components/hub";
import styles from "../components/hub/adaptive-hub.module.css";
import { useHubPersonalFeeds } from "../viewmodels/useHubPersonalFeeds";

const AI_COPILOT_DEMO_ENABLED = process.env.VITE_SCRIPE_AI_DEMO === "true";
const AiCopilotDemoHost = AI_COPILOT_DEMO_ENABLED
  ? dynamic(() =>
      import("@/features/ai-copilot-demo").then((m) => ({ default: m.AiCopilotDemoHost })),
    )
  : null;

function useOptionalRefreshNavigation(): (() => Promise<void>) | null {
  try {
    return useNavigation().refreshNavigation;
  } catch {
    return null;
  }
}

function matchesWorkspaceQuery(ws: WorkspaceGroup, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;
  return (
    ws.workspaceNameEn.toLowerCase().includes(q) ||
    ws.workspaceNameAr.toLowerCase().includes(q) ||
    ws.workspaceKey.toLowerCase().includes(q)
  );
}

function orderUnlockedWorkspaces(workspaces: WorkspaceGroup[]): WorkspaceGroup[] {
  const pinned = workspaces
    .filter((ws) => ws.isPinned)
    .sort((a, b) => {
      const aOrder = a.pinSortOrder ?? Number.MAX_SAFE_INTEGER;
      const bOrder = b.pinSortOrder ?? Number.MAX_SAFE_INTEGER;
      return aOrder !== bOrder ? aOrder - bOrder : a.workspaceSortOrder - b.workspaceSortOrder;
    });
  const unpinned = workspaces
    .filter((ws) => !ws.isPinned)
    .sort((a, b) => a.workspaceSortOrder - b.workspaceSortOrder);
  return [...pinned, ...unpinned];
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  if (target.isContentEditable) return true;
  return Boolean(target.closest('[role="dialog"], [role="menu"], [role="listbox"]'));
}

const NARROW_HUB_MEDIA_QUERY = "(max-width: 1180px)";

function subscribeNarrowHub(onStoreChange: () => void): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return () => {};
  }
  const mq = window.matchMedia(NARROW_HUB_MEDIA_QUERY);
  mq.addEventListener?.("change", onStoreChange);
  return () => mq.removeEventListener?.("change", onStoreChange);
}

function getNarrowHubSnapshot(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia(NARROW_HUB_MEDIA_QUERY).matches;
}

function getNarrowHubServerSnapshot(): boolean {
  return false;
}

function isAccessDeniedError(error: string | null | undefined): boolean {
  if (!error) return false;
  const lower = error.toLowerCase();
  return lower.includes("403") || lower.includes("forbidden") || lower.includes("denied");
}

/**
 * Dedicated Founder-Approved V05.1 S03 Adaptive Hub (`/hub`, `SCRIPE-824`).
 *
 * Invariants:
 * - Standalone Hub chrome with ZERO operational sidebar and ZERO Quick Actions.
 * - Single authorized tenant selector (`HubTopbar` -> `TopbarContextPill` -> `TenantContextSwitcherDialog`).
 * - Favorites before workspace grid on desktop; Search/Filters before Favorites on narrow screens
 *   (`<= 1180px`), keeping DOM focus order aligned with visual `grid-template-areas` via a
 *   hydration-safe `matchMedia("(max-width: 1180px)")` state flag.
 * - Tenant + actor scoped Recently Opened workspaces with zero cross-tenant/cross-user leakage.
 * - Independent `/assets/hub/arena.webp` backdrop with theme-aware WCAG AA contrast scrims.
 * - Full Loading (`@core/ui/skeleton`), Empty, Error, Denied (`403`), and Impersonation states.
 */
export function WorkspaceHubView() {
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const { activeTenantId } = useAdminContext();
  const hasTenantContext = Boolean(activeTenantId);
  const { workspaceGroups, isLoading, togglePin, setActiveWorkspace, setActiveRootItemId } =
    useWorkspace();
  const refreshNavigation = useOptionalRefreshNavigation();
  const { loaderState, switchWorkspace } = useWorkspaceTransition();
  const { hasAnyPermission } = usePermissions();
  const { language, direction, t } = useI18n();

  const actorId = useAppStore((s) => s.user?.username ?? s.user?.email ?? s.user?.id ?? "");
  const recentWorkspaceKeysByContext = useNavigationStore((s) => s.recentWorkspaceKeysByContext);
  const routesContextKey = useNavigationStore((s) => s.routesContextKey);
  const storeContextKey = useNavigationStore((s) => s.contextKey);
  const routesError = useNavigationStore((s) => s.routesError);
  const previousWorkspaceKey = useNavigationStore((s) => s.previousWorkspaceKey);
  const cachedWorkspaces = useNavigationStore((s) => s.workspaces);
  const routeDescriptors = useNavigationStore((s) => s.routeDescriptors);
  const recordRecentWorkspace = useNavigationStore((s) => s.recordRecentWorkspace);
  const navContextKey = routesContextKey || storeContextKey || "default";

  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<HubCategoryFilter>("all");
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [pinLoadingKeys, setPinLoadingKeys] = useState<Set<string>>(new Set());
  const [upgradeTarget, setUpgradeTarget] = useState<string | null>(null);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [liveAnnouncement, setLiveAnnouncement] = useState("");
  const [recentsVersion, setRecentsVersion] = useState(0);
  const isNarrowHub = useSyncExternalStore(
    subscribeNarrowHub,
    getNarrowHubSnapshot,
    getNarrowHubServerSnapshot,
  );

  const searchInputRef = useRef<HTMLInputElement>(null);
  const gridSectionRef = useRef<HTMLElement>(null);

  const feeds = useHubPersonalFeeds();
  const isImpersonating = feeds.isImpersonating;

  useEffect(() => {
    const state = useNavigationStore.getState();
    if (state.activeWorkspaceKey !== null) {
      state.setActiveWorkspace(null);
    }
  }, []);

  const canManageBilling = hasAnyPermission([
    SYSTEM_PERMISSIONS.BILLING_DASHBOARD_VIEW,
    SYSTEM_PERMISSIONS.BILLING_MANAGE,
    SYSTEM_PERMISSIONS.SUBSCRIPTIONS_VIEW,
    SYSTEM_PERMISSIONS.EDITIONS_VIEW,
  ]);

  const visibleWorkspaces = workspaceGroups.filter(
    (ws) =>
      hasTenantContext ||
      (!ws.isTenantOnly && !ws.isLocked && ws.lockReason !== "TenantContextRequired"),
  );
  const unlockedWorkspaces = visibleWorkspaces.filter((ws) => !ws.isLocked);
  const unlockedByKey = new Map<string, WorkspaceGroup>(
    unlockedWorkspaces.map((ws) => [ws.workspaceKey, ws]),
  );
  const orderedUnlockedWorkspaces = orderUnlockedWorkspaces(unlockedWorkspaces);
  const pinnedWorkspaces = orderedUnlockedWorkspaces.filter((ws) => ws.isPinned);

  const hasAdminFacet = unlockedWorkspaces.some((ws) => ws.workspaceType === "Admin");
  const hasModuleFacet = unlockedWorkspaces.some((ws) => ws.workspaceType === "Module");
  const showCategoryFilter = hasAdminFacet && hasModuleFacet;
  const effectiveCategory: HubCategoryFilter = showCategoryFilter ? categoryFilter : "all";
  const effectiveOnlyFavorites = onlyFavorites && pinnedWorkspaces.length > 0;

  const lockedWorkspaces =
    canManageBilling && hasTenantContext
      ? visibleWorkspaces.filter((ws) => ws.isLocked && ws.lockReason !== "TenantContextRequired")
      : [];

  const isSearchActive = searchQuery.trim().length > 0;
  const filteredUnlocked = orderedUnlockedWorkspaces.filter((ws) => {
    if (effectiveOnlyFavorites && !ws.isPinned) return false;
    if (effectiveCategory !== "all" && ws.workspaceType !== effectiveCategory) return false;
    return matchesWorkspaceQuery(ws, searchQuery);
  });
  const filteredLocked =
    effectiveOnlyFavorites || effectiveCategory === "Admin"
      ? []
      : lockedWorkspaces.filter((ws) => matchesWorkspaceQuery(ws, searchQuery));

  // Tenant + actor scoped recents merged with store context recents and filtered by live access
  const scopedStoredRecents =
    recentsVersion >= 0 ? readScopedHubRecents(activeTenantId, actorId) : [];
  const storeRecentKeys = recentWorkspaceKeysByContext[navContextKey] ?? [];
  const recentEntries = mergeAuthorizedHubRecents(
    scopedStoredRecents,
    storeRecentKeys,
    unlockedByKey,
  );

  const previousWorkspaceGroup = previousWorkspaceKey
    ? (unlockedByKey.get(previousWorkspaceKey) ?? null)
    : null;
  const previousWorkspaceTargetKey = previousWorkspaceGroup?.workspaceKey ?? null;
  const previousWorkspace = previousWorkspaceGroup
    ? {
        key: previousWorkspaceGroup.workspaceKey,
        name: previousWorkspaceGroup.getLocalizedName(language),
      }
    : null;

  const searchableItems = buildSearchIndex({
    workspaceGroups: visibleWorkspaces,
    cachedWorkspaces,
    routeDescriptors,
    language,
    t,
  });
  const quickJumpItems = filterQuickJumpItems(searchableItems, searchQuery, 6);

  const handleReturnToWorkspace = () => {
    if (!previousWorkspaceTargetKey) return;
    switchWorkspace(previousWorkspaceTargetKey);
  };

  const handleFocusSearch = () => {
    searchInputRef.current?.focus();
    searchInputRef.current?.select();
  };

  // Hub-scoped keyboard shortcuts: Cmd/Ctrl+K (focus/clear search), Alt+T (theme toggle),
  // printable type-anywhere -> search, and Escape -> clear search or return to previous workspace.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (isCommandSearchShortcut(event)) {
        event.preventDefault();
        if (document.activeElement === searchInputRef.current && searchQuery.trim().length > 0) {
          setSearchQuery("");
          searchInputRef.current?.blur();
        } else {
          searchInputRef.current?.focus();
          searchInputRef.current?.select();
        }
        return;
      }

      // Hub-scoped Alt+T theme toggle using physical KeyT (EN/AR layout invariant)
      if (
        event.altKey &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.shiftKey &&
        event.code === "KeyT" &&
        !isEditableTarget(event.target)
      ) {
        event.preventDefault();
        setTheme(resolvedTheme === "dark" ? "light" : "dark");
        return;
      }

      if (event.key === "Escape") {
        if (event.defaultPrevented) return;
        if (searchQuery.trim().length > 0) {
          event.preventDefault();
          setSearchQuery("");
          searchInputRef.current?.blur();
          return;
        }
        if (previousWorkspaceTargetKey && !isEditableTarget(event.target)) {
          event.preventDefault();
          switchWorkspace(previousWorkspaceTargetKey);
        }
        return;
      }

      // Type-anywhere ergonomics: single printable character outside inputs focuses & seeds search
      if (
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        event.key.length === 1 &&
        event.key !== " " &&
        !isEditableTarget(event.target)
      ) {
        event.preventDefault();
        const seed = event.key === "/" ? "" : event.key;
        setSearchQuery((prev) => `${prev}${seed}`);
        searchInputRef.current?.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [previousWorkspaceTargetKey, resolvedTheme, searchQuery, setTheme, switchWorkspace]);

  const handleTogglePin = async (key: string) => {
    if (isImpersonating) return;
    const targetWs = unlockedByKey.get(key);
    const wasPinned = Boolean(targetWs?.isPinned);
    setPinLoadingKeys((prev) => new Set(prev).add(key));
    try {
      await togglePin(key);
      if (targetWs) {
        const wsName = targetWs.getLocalizedName(language);
        setLiveAnnouncement(
          wasPinned
            ? t("workspaceHub.favorites.unpinnedAnnouncement", { name: wsName })
            : t("workspaceHub.favorites.pinnedAnnouncement", { name: wsName }),
        );
      }
    } catch {
      toast.error(t("workspaceHub.pin.toggleFailed"));
    } finally {
      setPinLoadingKeys((prev) => {
        const next = new Set(prev);
        next.delete(key);
        return next;
      });
    }
  };

  const handleOpenWorkspace = (ws: WorkspaceGroup) => {
    if (ws.isLocked) {
      if (canManageBilling && hasTenantContext) setUpgradeTarget(ws.workspaceKey);
      return;
    }
    recordScopedHubRecent(activeTenantId, actorId, ws.workspaceKey);
    if (navContextKey) recordRecentWorkspace(navContextKey, ws.workspaceKey);
    setRecentsVersion((v) => v + 1);
    switchWorkspace(ws.workspaceKey, { preserveHistory: true });
  };

  const handleQuickJumpSelect = (item: SearchableItem) => {
    recordScopedHubRecent(activeTenantId, actorId, item.workspaceKey);
    setActiveWorkspace(item.workspaceKey, false);
    if (item.rootItemId) setActiveRootItemId(item.rootItemId);
    if (navContextKey) recordRecentWorkspace(navContextKey, item.workspaceKey);
    setRecentsVersion((v) => v + 1);
    setSearchQuery("");
    startRoutingProgress();
    router.push(item.href);
  };

  const handleClearFilters = () => {
    setSearchQuery("");
    setCategoryFilter("all");
    setOnlyFavorites(false);
    searchInputRef.current?.focus();
  };

  const upgradeWs = upgradeTarget
    ? (visibleWorkspaces.find((w) => w.workspaceKey === upgradeTarget) ?? null)
    : null;

  if (isLoading) {
    return (
      <LoadingRegion
        loading={true}
        testId="hub-loading"
        className="flex min-h-0 flex-1 flex-col bg-nx-ground"
      >
        <HubLoadingSkeleton embeddedInLoadingRegion />
      </LoadingRegion>
    );
  }

  const isDenied = isAccessDeniedError(routesError);

  const renderLaunchpad = (copilotTrigger: React.ReactNode, copilotPanel: React.ReactNode) => (
    <div
      dir={direction}
      data-hub-root="true"
      data-testid="adaptive-hub-root"
      className="relative flex min-h-0 flex-1 overflow-hidden"
    >
      <a
        href="#hub-content"
        className="sr-only focus:not-sr-only focus:fixed focus:start-2 focus:top-2 focus:z-tooltip focus:rounded-nx-control focus:bg-nx-accent-fill focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-nx-on-fill focus:shadow-nx-focus focus:outline-none"
      >
        {t("nav.skipToContent")}
      </a>

      <output className="sr-only" aria-live="polite">
        {liveAnnouncement}
      </output>

      <NexusWorkspaceLoader
        show={loaderState.show}
        workspaceName={loaderState.workspaceName}
        workspaceAbbr={loaderState.workspaceAbbr}
        accentColor={loaderState.accentColor}
      />

      <div className={styles.hubCanvas}>
        <HubTopbar
          previousWorkspace={previousWorkspace}
          onReturnToWorkspace={handleReturnToWorkspace}
          onOpenSearch={handleFocusSearch}
          isSearchOpen={isSearchActive}
          onOpenContextSwitcher={() => setSwitcherOpen(true)}
          copilotTrigger={copilotTrigger}
          isImpersonating={feeds.isImpersonating}
          notifications={feeds.notifications}
          isLoadingNotifications={feeds.isLoadingNotifications}
          isNotificationsError={feeds.isNotificationsError}
          onRetryNotifications={() => void feeds.refetchNotifications()}
          onMarkNotificationAsRead={feeds.markNotificationAsRead}
          onMarkAllNotificationsAsRead={feeds.markAllNotificationsAsRead}
          isMarkingNotification={feeds.isMarkingNotification}
          activity={feeds.activity}
          isLoadingActivity={feeds.isLoadingActivity}
          isActivityError={feeds.isActivityError}
          onRetryActivity={() => void feeds.refetchActivity()}
        />

        <main id="hub-content" tabIndex={-1} className="min-h-0 flex-1 focus:outline-none">
          {routesError ? (
            <div className="mx-auto flex max-w-lg flex-col items-center justify-center px-4 py-16 text-center">
              <div
                data-testid={isDenied ? "hub-access-denied" : "hub-navigation-error"}
                className="w-full rounded-2xl border border-nx-line-hi bg-nx-surface p-6 text-center shadow-nx-popover"
              >
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-nx-line-hi bg-nx-raised text-nx-danger">
                  {isDenied ? (
                    <ShieldOff className="h-6 w-6" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="h-6 w-6" aria-hidden="true" />
                  )}
                </div>
                <h1 className="text-lg font-semibold text-nx-ink">
                  {isDenied
                    ? t("workspaceHub.errorState.deniedTitle")
                    : t("workspaceHub.errorState.title")}
                </h1>
                <p className="mt-2 text-sm text-nx-ink-2">
                  {isDenied
                    ? t("workspaceHub.errorState.deniedDescription")
                    : t("workspaceHub.errorState.description")}
                </p>
                {refreshNavigation && (
                  <Button
                    type="button"
                    variant="default"
                    data-testid="hub-error-retry-btn"
                    onClick={() => void refreshNavigation()}
                    className="mt-5 gap-2"
                  >
                    <RefreshCw className="h-4 w-4" aria-hidden="true" />
                    <span>{t("workspaceHub.errorState.retry")}</span>
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <div className={styles.hubStage} data-testid="hub-stage">
              {/* Impersonation Notice */}
              {isImpersonating && (
                <div className={styles.areaNotice}>
                  <output
                    data-testid="hub-impersonation-notice"
                    className="mx-auto flex max-w-[680px] items-start gap-2.5 rounded-nx-md border border-warning-strong/40 bg-warning/15 px-4 py-2.5 text-start text-xs leading-relaxed text-nx-ink-2"
                  >
                    <ShieldAlert
                      className="mt-0.5 h-4 w-4 shrink-0 text-nx-warning-strong"
                      aria-hidden="true"
                    />
                    <span>{t("workspaceHub.impersonationHidden")}</span>
                  </output>
                </div>
              )}

              {/* Hero Intro */}
              <div className={styles.areaIntro}>
                <div className={styles.heroHeading}>
                  <span className={styles.heroIconBox} aria-hidden="true">
                    <Layers className="h-6 w-6" />
                  </span>
                  <div className="min-w-0">
                    <h1 className={styles.heroTitle}>{t("workspaceHub.hero.title")}</h1>
                    <p className={styles.heroSubtitle}>{t("workspaceHub.hero.subtitle")}</p>
                  </div>
                </div>
              </div>

              {/* Search & Filter (before Favorites on <=1180px, after Title on desktop >1180px: HB-01) */}
              {isNarrowHub && unlockedWorkspaces.length > 0 && (
                <HubFilterBar
                  query={searchQuery}
                  onQueryChange={setSearchQuery}
                  category={effectiveCategory}
                  onCategoryChange={setCategoryFilter}
                  showCategoryFilter={showCategoryFilter}
                  quickJumpItems={quickJumpItems}
                  onSelectQuickJump={handleQuickJumpSelect}
                  inputRef={searchInputRef}
                />
              )}

              {/* Favorites Bar */}
              {unlockedWorkspaces.length > 0 && (
                <div className={styles.areaFavorites}>
                  <HubFavoritesBar
                    favorites={pinnedWorkspaces}
                    language={language}
                    onlyFavorites={effectiveOnlyFavorites}
                    onToggleOnlyFavorites={() => {
                      setOnlyFavorites((prev) => !prev);
                      gridSectionRef.current?.scrollIntoView?.({
                        behavior: "smooth",
                        block: "nearest",
                      });
                    }}
                    onOpenWorkspace={handleOpenWorkspace}
                    onUnpinWorkspace={(key) => void handleTogglePin(key)}
                    isPinDisabled={isImpersonating}
                    pinLoadingKeys={pinLoadingKeys}
                  />
                </div>
              )}

              {/* All Workspaces Section Title */}
              {unlockedWorkspaces.length > 0 && (
                <div className={styles.areaTitle}>
                  <h2 className={styles.sectionTitle}>
                    <LayoutGrid className="h-4 w-4 text-nx-accent" aria-hidden="true" />
                    <span>{t("workspaceHub.favorites.allWorkspacesTitle")}</span>
                  </h2>
                </div>
              )}

              {/* Desktop (>1180px) Search & Filter aligned to "title filters" row */}
              {!isNarrowHub && unlockedWorkspaces.length > 0 && (
                <HubFilterBar
                  query={searchQuery}
                  onQueryChange={setSearchQuery}
                  category={effectiveCategory}
                  onCategoryChange={setCategoryFilter}
                  showCategoryFilter={showCategoryFilter}
                  quickJumpItems={quickJumpItems}
                  onSelectQuickJump={handleQuickJumpSelect}
                  inputRef={searchInputRef}
                />
              )}

              {/* Workspace Cards Grid / Empty State */}
              <div className={styles.areaGrid}>
                {unlockedWorkspaces.length === 0 ? (
                  <EmptyState
                    size="lg"
                    icon={LayoutGrid}
                    title={t("workspaceHub.emptyState")}
                    description={t("workspaceHub.emptyStateHint")}
                  />
                ) : filteredUnlocked.length === 0 &&
                  quickJumpItems.length === 0 &&
                  filteredLocked.length === 0 ? (
                  <EmptyState
                    icon={SearchX}
                    title={t("workspaceHub.noResults")}
                    action={
                      <Button
                        type="button"
                        variant="outline"
                        data-testid="hub-clear-filters-btn"
                        onClick={handleClearFilters}
                      >
                        {t("workspaceHub.search.clear")}
                      </Button>
                    }
                  />
                ) : (
                  filteredUnlocked.length > 0 && (
                    <section
                      ref={gridSectionRef}
                      aria-label={t("workspaceHub.launchpad.appsGridAria")}
                    >
                      <div className={styles.workspaceGrid} data-testid="hub-workspace-grid">
                        {filteredUnlocked.map((ws) => (
                          <HubWorkspaceCard
                            key={ws.workspaceKey}
                            workspace={ws}
                            language={language}
                            isPinDisabled={isImpersonating}
                            isPinLoading={pinLoadingKeys.has(ws.workspaceKey)}
                            onOpen={handleOpenWorkspace}
                            onTogglePin={(key) => void handleTogglePin(key)}
                          />
                        ))}
                      </div>
                    </section>
                  )
                )}
              </div>

              {/* Recently Opened Workspaces (Tenant + Actor Scoped) */}
              {!isSearchActive && unlockedWorkspaces.length > 0 && (
                <div className={styles.areaRecent}>
                  <HubRecentWorkspaces
                    entries={recentEntries}
                    language={language}
                    onOpenWorkspace={handleOpenWorkspace}
                  />
                </div>
              )}

              {/* Locked Workspaces Available to Unlock (Billing-Authorized Tenant Admins Only) */}
              {canManageBilling && hasTenantContext && filteredLocked.length > 0 && (
                <div className={styles.areaUnlock}>
                  <HubUnlockSection
                    lockedWorkspaces={filteredLocked}
                    upgradeTargetWorkspace={upgradeWs}
                    language={language}
                    hasTenantContext={hasTenantContext}
                    onSelectLocked={handleOpenWorkspace}
                    onCloseDialog={() => setUpgradeTarget(null)}
                    onConfirmUpgrade={(needsTenant) => {
                      setUpgradeTarget(null);
                      if (needsTenant) setSwitcherOpen(true);
                      else router.push("/my-subscription");
                    }}
                  />
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {copilotPanel}
      <TenantContextSwitcherDialog open={switcherOpen} onOpenChange={setSwitcherOpen} />
    </div>
  );

  if (AiCopilotDemoHost) {
    return (
      <AiCopilotDemoHost>
        {({ triggerNode, panelNode }) => renderLaunchpad(triggerNode, panelNode)}
      </AiCopilotDemoHost>
    );
  }

  return renderLaunchpad(null, null);
}
