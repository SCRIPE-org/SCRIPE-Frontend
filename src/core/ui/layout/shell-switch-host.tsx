"use client";

import React, {
  Component,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import dynamic from "@core/routing/dynamic";
import { QueryClientContext, type QueryClient } from "@tanstack/react-query";
import { appLogger } from "@core/common/logger";
import { getUserSubscriptionFetcher } from "@core/hooks/user-feature-bridge";
import { useCurrentTenantId } from "@core/providers/tenant-context-provider";
import { useOptionalWorkspace } from "@core/providers/workspace-provider";
import { NexusLayout } from "@core/ui/layout/nexus/nexus-layout";
import { LoadingRegion } from "@core/ui/loading-region";
import { ShellBootstrapSkeleton } from "@core/ui/skeleton-composites";
import {
  DEFAULT_SHELL_KIND,
  WorkspaceLoaderOverlay,
  WorkspaceTransitionContext,
  isShellKillSwitchDomActive,
  readAdaptiveEntitlementFromFeatures,
  readClientShellPreference,
  resolveRuntimeShell,
  subscribeShellPreferenceChange,
  useWorkspaceTransition,
  type ShellEntitlementFeatureEntry,
  type ShellKind,
} from "@core/ui/layout/shared";

function AdaptiveShellLoadingFallback() {
  return (
    <div
      data-testid="adaptive-shell-loading"
      data-shell-host="adaptive"
      className="flex min-h-0 flex-1 bg-nx-ground text-nx-ink"
    >
      <LoadingRegion loading={true} className="flex min-w-0 flex-1">
        <ShellBootstrapSkeleton variant="app" />
      </LoadingRegion>
    </div>
  );
}

/**
 * Adaptive shell is lazily loaded ONLY when the runtime 4-tier switch resolves `"adaptive"`.
 * Legacy Nexus stays statically imported so the default shell renders synchronously with zero
 * additional chunk latency or test-timing regressions.
 */
const AdaptiveShellHost = dynamic(
  () =>
    import("./adaptive/adaptive-shell-placeholder").then((m) => ({
      default: m.AdaptiveShellPlaceholder,
    })),
  {
    ssr: false,
    loading: () => <AdaptiveShellLoadingFallback />,
  },
);

interface AdaptiveShellErrorBoundaryProps {
  children: React.ReactNode;
  onError: () => void;
}

interface AdaptiveShellErrorBoundaryState {
  hasError: boolean;
}

/**
 * Contains lazy adaptive-shell chunk or render failures locally inside `ShellSwitchHost`
 * so the dashboard and any queued step-up recovery prompts immediately fall back to Legacy Nexus.
 */
class AdaptiveShellErrorBoundary extends Component<
  AdaptiveShellErrorBoundaryProps,
  AdaptiveShellErrorBoundaryState
> {
  state: AdaptiveShellErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): AdaptiveShellErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    appLogger.error("[ShellSwitchHost] Adaptive shell failed; falling back to Legacy Nexus.", {
      message: error.message,
    });
    this.props.onError();
  }

  render() {
    if (this.state.hasError) {
      return null;
    }
    return this.props.children;
  }
}

/**
 * Attaches the single persistent route-content portal node into whichever shell's `<main>`
 * landmark is currently active, preserving 100% of operational page state (wizard steps,
 * unsaved forms, component mount identity) across `legacy-nexus <-> adaptive` switches.
 */
function ShellContentSlot({ contentHost }: { contentHost: HTMLDivElement }) {
  const slotRef = useRef<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    const slot = slotRef.current;
    if (!slot) return;
    if (contentHost.parentNode !== slot) {
      slot.appendChild(contentHost);
    }
    return () => {
      if (contentHost.parentNode === slot) {
        slot.removeChild(contentHost);
      }
    };
  }, [contentHost]);

  return <div ref={slotRef} className="w-full min-w-0" data-testid="shell-content-slot" />;
}

/**
 * Hosts `useWorkspaceTransition` and `<WorkspaceLoaderOverlay>` above the shell switch branch
 * so in-flight workspace launches and target settlement survive runtime shell changes.
 */
function HostWorkspaceTransitionProvider({ children }: { children: React.ReactNode }) {
  const { loaderState, switchWorkspace, goBackWorkspace } = useWorkspaceTransition();
  const contextValue = useMemo(
    () => ({ switchWorkspace, goBackWorkspace, isHostManaged: true }),
    [switchWorkspace, goBackWorkspace],
  );

  return (
    <WorkspaceTransitionContext.Provider value={contextValue}>
      <WorkspaceLoaderOverlay
        show={loaderState.show}
        workspaceName={loaderState.workspaceName}
        workspaceAbbr={loaderState.workspaceAbbr}
        accentColor={loaderState.accentColor}
      />
      {children}
    </WorkspaceTransitionContext.Provider>
  );
}

function subscribeKillSwitchDom(listener: () => void): () => void {
  if (typeof document === "undefined" || typeof MutationObserver === "undefined") {
    return () => {};
  }
  const observer = new MutationObserver(() => listener());
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-shell-kill-switch"],
  });
  return () => observer.disconnect();
}

function readScopedAdaptiveEntitlement(
  queryClient: QueryClient | undefined,
  tenantScopeKey: string,
  hasSubscriptionFetcher: boolean,
): boolean | null {
  if (!queryClient) {
    return hasSubscriptionFetcher ? false : null;
  }

  const query = queryClient.getQueryCache().find({
    queryKey: ["user-subscription", "me", tenantScopeKey],
    exact: true,
  });

  if (query?.state.status === "success") {
    const data = query.state.data as
      | { features?: readonly ShellEntitlementFeatureEntry[] | null }
      | null
      | undefined;
    return readAdaptiveEntitlementFromFeatures(data?.features);
  }

  // When a live subscription fetcher is wired, stay safely on Legacy Nexus while the
  // current-scope subscription is pending or errored so denials are enforced before mount.
  if (hasSubscriptionFetcher) {
    return false;
  }

  return null;
}

/** Props for {@link ShellSwitchHost}. */
export interface ShellSwitchHostProps {
  /** Operational workspace route content rendered inside the selected shell. */
  children: React.ReactNode;
  /** Optional deterministic override for kill-switch state (primarily for tests). */
  killSwitchOverride?: boolean;
  /** Optional deterministic override for `Shell.Adaptive.Enabled` entitlement. */
  entitlementOverride?: boolean | null;
}

/**
 * Runtime shell switch host mounted inside `<AuthenticatedShellFrame>`.
 *
 * Evaluates the 4-tier runtime precedence ladder (`kill-switch -> entitlement -> preference ->
 * default "legacy-nexus"`), syncs `html[data-shell]` orthogonally to `data-layout="nexus"`,
 * restores `html[data-shell="legacy-nexus"]` on unmount so `/hub`, `/studio`, `(account)`, and
 * `(auth)` stay isolated, preserves route subtree state across runtime switches, and keeps
 * a single shared `AppProvider`/`QueryClient` tree.
 */
export function ShellSwitchHost({
  children,
  killSwitchOverride,
  entitlementOverride,
}: ShellSwitchHostProps) {
  const queryClient = useContext(QueryClientContext);
  const tenantId = useCurrentTenantId();
  const tenantScopeKey = tenantId ?? "host";
  const workspaceContext = useOptionalWorkspace();
  const subscriptionFetcher = getUserSubscriptionFetcher();
  const hasSubscriptionFetcher = Boolean(subscriptionFetcher);

  const [adaptiveLoadFailed, setAdaptiveLoadFailed] = useState(false);

  const [contentHost] = useState<HTMLDivElement | null>(() => {
    if (typeof document === "undefined") return null;
    const host = document.createElement("div");
    host.className = "w-full min-w-0";
    host.dataset.shellContentPortal = "true";
    return host;
  });

  const preference = useSyncExternalStore(
    subscribeShellPreferenceChange,
    readClientShellPreference,
    () => null,
  );

  const [prevPreference, setPrevPreference] = useState(preference);
  if (preference !== prevPreference) {
    setPrevPreference(preference);
    if (preference !== "adaptive" && adaptiveLoadFailed) {
      setAdaptiveLoadFailed(false);
    }
  }

  const domKillSwitch = useSyncExternalStore(
    subscribeKillSwitchDom,
    isShellKillSwitchDomActive,
    () => false,
  );

  const killSwitchActive = killSwitchOverride ?? domKillSwitch;

  const subscribeQueryCache = useCallback(
    (listener: () => void) => {
      if (!queryClient) return () => {};
      return queryClient.getQueryCache().subscribe(listener);
    },
    [queryClient],
  );

  const getEntitlementSnapshot = useCallback(
    () => readScopedAdaptiveEntitlement(queryClient, tenantScopeKey, hasSubscriptionFetcher),
    [queryClient, tenantScopeKey, hasSubscriptionFetcher],
  );

  const cachedEntitlement = useSyncExternalStore(
    subscribeQueryCache,
    getEntitlementSnapshot,
    () => null,
  );

  // Actively load the current-scope subscription entitlement before Adaptive mounts whenever
  // the user selects Adaptive and no deterministic override is supplied.
  useEffect(() => {
    if (
      !queryClient ||
      !subscriptionFetcher ||
      killSwitchActive ||
      entitlementOverride !== undefined ||
      preference !== "adaptive"
    ) {
      return;
    }

    void queryClient
      .ensureQueryData({
        queryKey: ["user-subscription", "me", tenantScopeKey],
        queryFn: () => subscriptionFetcher(),
        staleTime: 5 * 60 * 1000,
      })
      .catch(() => undefined);
  }, [
    queryClient,
    subscriptionFetcher,
    killSwitchActive,
    entitlementOverride,
    preference,
    tenantScopeKey,
  ]);

  const resolvedShell: ShellKind = resolveRuntimeShell({
    killSwitchActive,
    adaptiveEntitled: entitlementOverride !== undefined ? entitlementOverride : cachedEntitlement,
    preference,
  });

  const activeShell: ShellKind = adaptiveLoadFailed ? DEFAULT_SHELL_KIND : resolvedShell;

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.dataset.shell = activeShell;
    return () => {
      document.documentElement.dataset.shell = DEFAULT_SHELL_KIND;
    };
  }, [activeShell]);

  const handleAdaptiveError = useCallback(() => {
    setAdaptiveLoadFailed(true);
  }, []);

  const shellContent = contentHost ? <ShellContentSlot contentHost={contentHost} /> : children;

  const shellTree =
    activeShell === "adaptive" ? (
      <AdaptiveShellErrorBoundary onError={handleAdaptiveError}>
        <AdaptiveShellHost>{shellContent}</AdaptiveShellHost>
      </AdaptiveShellErrorBoundary>
    ) : (
      <NexusLayout>{shellContent}</NexusLayout>
    );

  return (
    <div
      className="flex min-h-0 flex-1 overflow-hidden"
      data-shell={activeShell}
      data-testid="shell-switch-host"
    >
      {workspaceContext ? (
        <HostWorkspaceTransitionProvider>{shellTree}</HostWorkspaceTransitionProvider>
      ) : (
        shellTree
      )}
      {contentHost ? createPortal(children, contentHost) : null}
    </div>
  );
}
