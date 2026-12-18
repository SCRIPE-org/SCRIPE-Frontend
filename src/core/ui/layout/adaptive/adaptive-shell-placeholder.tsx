"use client";

import React, { Suspense, lazy, useCallback, useRef, useState } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import {
  WorkspaceTransitionContext,
  type WorkspaceTransitionContextType,
} from "@core/ui/layout/shared/workspace-transition-context";
import { cn } from "@core/common/utils";
import type { AdaptiveShellChromeMeta } from "./AdaptiveShellLayout";
import styles from "./adaptive-shell.module.css";

/** Props for {@link AdaptiveShellPlaceholder}. */
export interface AdaptiveShellPlaceholderProps {
  /** Operational route content rendered inside the isolated adaptive shell host. */
  children: React.ReactNode;
}

const LazyAdaptiveShellChromeHost = lazy(() =>
  import("./AdaptiveShellLayout").then((m) => ({ default: m.AdaptiveShellChromeHost })),
);

const INITIAL_SHELL_META: AdaptiveShellChromeMeta = {
  navMode: "expanded",
  viewportBand: "desktop",
  drawerOpen: false,
  isNavigating: false,
};

/**
 * Compatibility host export consumed by `ShellSwitchHost`'s dynamic import seam (`SCRIPE-822`).
 *
 * Keeps `<main id="nexus-content">{children}</main>` permanently mounted outside the lazy
 * chrome `<Suspense>` boundary so route component state (e.g. typed inputs) never resets
 * when the Adaptive Shell chrome chunk resolves, while keeping the placeholder entry light.
 */
export function AdaptiveShellPlaceholder({ children }: AdaptiveShellPlaceholderProps) {
  const { direction, t } = useI18n();
  const canvasRef = useRef<HTMLDivElement>(null);
  const [breadcrumbSlot, setBreadcrumbSlot] = useState<HTMLDivElement | null>(null);
  const [shellMeta, setShellMeta] = useState<AdaptiveShellChromeMeta>(INITIAL_SHELL_META);
  const [transitionContext, setTransitionContext] = useState<WorkspaceTransitionContextType>(
    () => ({
      switchWorkspace: () => {},
      goBackWorkspace: () => {},
    }),
  );

  const handleShellMetaChange = useCallback((next: AdaptiveShellChromeMeta) => {
    setShellMeta((prev) =>
      prev.navMode === next.navMode &&
      prev.viewportBand === next.viewportBand &&
      prev.drawerOpen === next.drawerOpen &&
      prev.isNavigating === next.isNavigating
        ? prev
        : next,
    );
  }, []);

  const handleTransitionBridgeChange = useCallback((next: WorkspaceTransitionContextType) => {
    setTransitionContext((prev) =>
      prev.switchWorkspace === next.switchWorkspace && prev.goBackWorkspace === next.goBackWorkspace
        ? prev
        : next,
    );
  }, []);

  return (
    <WorkspaceTransitionContext.Provider value={transitionContext}>
      <div
        data-testid="adaptive-shell-placeholder"
        data-shell-host="adaptive"
        className={cn(
          "flex min-h-0 flex-1 overflow-hidden bg-nx-ground text-nx-ink",
          direction === "rtl" ? "rtl" : "ltr",
        )}
      >
        <div
          data-testid="adaptive-shell-layout"
          data-shell-host="adaptive"
          data-nav-mode={shellMeta.navMode}
          data-viewport-band={shellMeta.viewportBand}
          className={cn(styles.shellRoot, direction === "rtl" ? "rtl" : "ltr")}
        >
          {/* Skip link & main landmark live OUTSIDE Suspense so route children mount once with zero state reset */}
          <a
            href="#nexus-content"
            className="sr-only focus:not-sr-only focus:fixed focus:start-2 focus:top-2 focus:z-tooltip focus:rounded-nx-control focus:bg-nx-accent-fill focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-nx-on-fill focus:shadow-nx-focus focus:outline-none"
          >
            {t("nav.skipToContent")}
          </a>

          <Suspense fallback={null}>
            <LazyAdaptiveShellChromeHost
              breadcrumbSlot={breadcrumbSlot}
              canvasRef={canvasRef}
              onShellMetaChange={handleShellMetaChange}
              onTransitionBridgeChange={handleTransitionBridgeChange}
            />
          </Suspense>

          <div
            ref={canvasRef}
            aria-hidden={shellMeta.drawerOpen ? "true" : undefined}
            className={styles.canvas}
          >
            <div ref={setBreadcrumbSlot} className="contents" />
            <main
              id="nexus-content"
              tabIndex={-1}
              className="min-h-0 flex-1 outline-none"
              style={{
                opacity: shellMeta.isNavigating ? 0.35 : 1,
              }}
            >
              {children}
            </main>
          </div>
        </div>
      </div>
    </WorkspaceTransitionContext.Provider>
  );
}
