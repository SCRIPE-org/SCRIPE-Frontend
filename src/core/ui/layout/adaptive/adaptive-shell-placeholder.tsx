"use client";

import React, { Suspense, lazy } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { cn } from "@core/common/utils";

/** Props for {@link AdaptiveShellPlaceholder}. */
export interface AdaptiveShellPlaceholderProps {
  /** Operational route content rendered inside the isolated adaptive shell host. */
  children: React.ReactNode;
}

const LazyAdaptiveShellLayout = lazy(() =>
  import("./AdaptiveShellLayout").then((m) => ({ default: m.AdaptiveShellLayout })),
);

/**
 * Compatibility host export consumed by `ShellSwitchHost`'s dynamic import seam (`SCRIPE-822`).
 *
 * Mounts the production {@link AdaptiveShellLayout} (`SCRIPE-823`) while preserving the
 * `adaptive-shell-placeholder` root anchor, `#nexus-content` landmark, and immediate route
 * content availability during chunk streaming so runtime shell switches stay instantaneous.
 */
export function AdaptiveShellPlaceholder({ children }: AdaptiveShellPlaceholderProps) {
  const { direction, t } = useI18n();

  return (
    <div
      data-testid="adaptive-shell-placeholder"
      data-shell-host="adaptive"
      className={cn(
        "flex min-h-0 flex-1 overflow-hidden bg-nx-ground text-nx-ink",
        direction === "rtl" ? "rtl" : "ltr",
      )}
    >
      <Suspense
        fallback={
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            <a
              href="#nexus-content"
              className="sr-only focus:not-sr-only focus:fixed focus:start-2 focus:top-2 focus:z-tooltip focus:rounded-nx-control focus:bg-nx-accent-fill focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-nx-on-fill focus:shadow-nx-focus focus:outline-none"
            >
              {t("nav.skipToContent")}
            </a>
            <main
              id="nexus-content"
              tabIndex={-1}
              className="min-h-0 flex-1 overflow-auto outline-none"
            >
              {children}
            </main>
          </div>
        }
      >
        <LazyAdaptiveShellLayout>{children}</LazyAdaptiveShellLayout>
      </Suspense>
    </div>
  );
}
