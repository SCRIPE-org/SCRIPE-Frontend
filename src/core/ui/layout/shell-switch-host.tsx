"use client";

import React, { useCallback, useContext, useEffect, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import { QueryClientContext, type QueryClient } from "@tanstack/react-query";
import { NexusLayout } from "@core/ui/layout/nexus/nexus-layout";
import { LoadingRegion } from "@core/ui/loading-region";
import { ShellBootstrapSkeleton } from "@core/ui/skeleton-composites";
import {
  DEFAULT_SHELL_KIND,
  isShellKillSwitchDomActive,
  readAdaptiveEntitlementFromFeatures,
  readClientShellPreference,
  resolveRuntimeShell,
  subscribeShellPreferenceChange,
  type ShellEntitlementFeatureEntry,
  type ShellKind,
} from "@core/ui/layout/shared/shell-switch-config";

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

function readCachedAdaptiveEntitlement(queryClient: QueryClient | undefined): boolean | null {
  if (!queryClient) return null;
  const cachedQueries = queryClient
    .getQueryCache()
    .findAll({ queryKey: ["user-subscription", "me"] });
  for (const query of cachedQueries) {
    const data = query.state.data as
      | { features?: readonly ShellEntitlementFeatureEntry[] | null }
      | null
      | undefined;
    const result = readAdaptiveEntitlementFromFeatures(data?.features);
    if (result !== null) return result;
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
 * `(auth)` stay isolated, and preserves a single shared `AppProvider`/`QueryClient` tree.
 */
export function ShellSwitchHost({
  children,
  killSwitchOverride,
  entitlementOverride,
}: ShellSwitchHostProps) {
  const queryClient = useContext(QueryClientContext);

  const preference = useSyncExternalStore(
    subscribeShellPreferenceChange,
    readClientShellPreference,
    () => null,
  );

  const domKillSwitch = useSyncExternalStore(
    subscribeKillSwitchDom,
    isShellKillSwitchDomActive,
    () => false,
  );

  const subscribeQueryCache = useCallback(
    (listener: () => void) => {
      if (!queryClient) return () => {};
      return queryClient.getQueryCache().subscribe(listener);
    },
    [queryClient],
  );

  const getEntitlementSnapshot = useCallback(
    () => readCachedAdaptiveEntitlement(queryClient),
    [queryClient],
  );

  const cachedEntitlement = useSyncExternalStore(
    subscribeQueryCache,
    getEntitlementSnapshot,
    () => null,
  );

  const activeShell: ShellKind = resolveRuntimeShell({
    killSwitchActive: killSwitchOverride ?? domKillSwitch,
    adaptiveEntitled: entitlementOverride !== undefined ? entitlementOverride : cachedEntitlement,
    preference,
  });

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.dataset.shell = activeShell;
    return () => {
      document.documentElement.dataset.shell = DEFAULT_SHELL_KIND;
    };
  }, [activeShell]);

  return (
    <div
      className="flex min-h-0 flex-1 overflow-hidden"
      data-shell={activeShell}
      data-testid="shell-switch-host"
    >
      {activeShell === "adaptive" ? (
        <AdaptiveShellHost>{children}</AdaptiveShellHost>
      ) : (
        <NexusLayout>{children}</NexusLayout>
      )}
    </div>
  );
}
