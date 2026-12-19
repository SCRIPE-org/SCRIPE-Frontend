"use client";

import React, { Component, useCallback, useEffect, useState, useSyncExternalStore } from "react";
import dynamic from "@core/routing/dynamic";
import { appLogger } from "@core/common/logger";
import {
  DEFAULT_HUB_KIND,
  isHubKillSwitchDomActive,
  readClientHubPreference,
  resolveRuntimeHub,
  subscribeHubPreferenceChange,
  type HubKind,
} from "@core/ui/layout/shared/hub-switch-config";
import { WorkspaceHubView } from "../views/WorkspaceHubView";
import { LegacyHubLaunchpadFallback } from "./LegacyHubLaunchpadFallback";

/**
 * Legacy pre-V05.1 Hub (`80c4d2055`) is lazily loaded ONLY when the runtime hub switch
 * resolves `"legacy"` (`SCRIPE_HUB_KILL_SWITCH`, `?hub=legacy`, `scr_hub_mode`) or when
 * the V05.1 Adaptive Hub throws inside the local error boundary.
 */
const LegacyHubLazyHost = dynamic(
  () => import("./LegacyWorkspaceHubView").then((m) => ({ default: m.LegacyWorkspaceHubView })),
  {
    ssr: false,
    loading: () => <LegacyHubLaunchpadFallback />,
  },
);

interface AdaptiveHubErrorBoundaryProps {
  children: React.ReactNode;
  onError: () => void;
}

interface AdaptiveHubErrorBoundaryState {
  hasError: boolean;
}

/**
 * Contains runtime failures in the V05.1 Adaptive Hub locally and transparently falls back
 * to the protected pre-V05.1 Legacy Hub backup without stranding the user.
 */
class AdaptiveHubErrorBoundary extends Component<
  AdaptiveHubErrorBoundaryProps,
  AdaptiveHubErrorBoundaryState
> {
  state: AdaptiveHubErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): AdaptiveHubErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    appLogger.error("[HubSwitchHost] Adaptive hub failed; falling back to Legacy Hub.", {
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

function subscribeHubKillSwitchDom(listener: () => void): () => void {
  if (typeof document === "undefined" || typeof MutationObserver === "undefined") {
    return () => {};
  }
  const observer = new MutationObserver(() => listener());
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-hub-kill-switch"],
  });
  return () => observer.disconnect();
}

/** Props for {@link HubSwitchHost}. */
export interface HubSwitchHostProps {
  /** Server-resolved kill-switch state passed from `/hub/page.tsx` for flash-free SSR hydration. */
  initialKillSwitchActive?: boolean;
  /** Server-resolved `scr_hub_mode` cookie value passed from `/hub/page.tsx` for flash-free SSR hydration. */
  initialPreference?: HubKind | null;
  /** Optional deterministic override for kill-switch state (primarily for tests). */
  killSwitchOverride?: boolean;
  /** Optional deterministic preference override (primarily for tests). */
  preferenceOverride?: HubKind | null;
  /** Optional custom adaptive Hub slot (primarily for error-boundary fallback tests). */
  adaptiveSlot?: React.ReactNode;
}

/**
 * Runtime Hub switch host mounted at `/hub`.
 *
 * Defaults to the shipped V05.1 Adaptive Hub (`"adaptive"`), while preserving instant
 * runtime rollback to the exact pre-V05.1 Legacy Hub (`80c4d2055`) via:
 *   1. `SCRIPE_HUB_KILL_SWITCH` -> `html[data-hub-kill-switch="true"]`
 *   2. `?hub=legacy` query override or `scr_hub_mode` localStorage/cookie
 *   3. Local `AdaptiveHubErrorBoundary` automatic fallback on runtime error
 *   4. Dedicated `/hub/legacy` route (always renders Legacy Hub directly)
 */
export function HubSwitchHost({
  initialKillSwitchActive = false,
  initialPreference = null,
  killSwitchOverride,
  preferenceOverride,
  adaptiveSlot,
}: HubSwitchHostProps) {
  const [adaptiveFailed, setAdaptiveFailed] = useState(false);

  const clientPreference = useSyncExternalStore(
    subscribeHubPreferenceChange,
    readClientHubPreference,
    () => initialPreference,
  );
  const preference = preferenceOverride !== undefined ? preferenceOverride : clientPreference;

  const [prevPreference, setPrevPreference] = useState(preference);
  if (preference !== prevPreference) {
    setPrevPreference(preference);
    if (preference !== "adaptive" && adaptiveFailed) {
      setAdaptiveFailed(false);
    }
  }

  const domKillSwitch = useSyncExternalStore(
    subscribeHubKillSwitchDom,
    isHubKillSwitchDomActive,
    () => initialKillSwitchActive,
  );
  const killSwitchActive = killSwitchOverride ?? domKillSwitch;

  const resolvedHub: HubKind = resolveRuntimeHub({
    killSwitchActive,
    preference,
  });
  const activeHub: HubKind = adaptiveFailed ? "legacy" : resolvedHub;

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.dataset.hub = activeHub;
    return () => {
      document.documentElement.dataset.hub = DEFAULT_HUB_KIND;
    };
  }, [activeHub]);

  const handleAdaptiveError = useCallback(() => {
    setAdaptiveFailed(true);
  }, []);

  return (
    <div
      className="flex min-h-0 flex-1 flex-col"
      data-hub={activeHub}
      data-testid="hub-switch-host"
    >
      {activeHub === "legacy" ? (
        <LegacyHubLazyHost />
      ) : (
        <AdaptiveHubErrorBoundary onError={handleAdaptiveError}>
          {adaptiveSlot ?? <WorkspaceHubView />}
        </AdaptiveHubErrorBoundary>
      )}
    </div>
  );
}
