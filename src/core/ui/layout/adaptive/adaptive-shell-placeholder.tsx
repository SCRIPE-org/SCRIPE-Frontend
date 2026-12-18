"use client";

import React from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { cn } from "@core/common/utils";

/** Props for {@link AdaptiveShellPlaceholder}. */
export interface AdaptiveShellPlaceholderProps {
  /** Operational route content rendered inside the isolated adaptive shell host. */
  children: React.ReactNode;
}

/**
 * Isolated `SCRIPE-822` Adaptive Shell host placeholder (`SCRIPE-823` swap point).
 *
 * Keeps skip-to-content accessibility and `#nexus-content` landmark parity under the
 * single shared `AppProvider`/`AuthenticatedShellFrame` tree so runtime switches
 * (`legacy-nexus <-> adaptive`) never duplicate auth/bootstrap providers or lose focus targets.
 */
export function AdaptiveShellPlaceholder({ children }: AdaptiveShellPlaceholderProps) {
  const { direction, t } = useI18n();

  return (
    <div
      data-testid="adaptive-shell-placeholder"
      data-shell-host="adaptive"
      className={cn(
        "flex min-h-0 flex-1 flex-col overflow-hidden bg-nx-ground text-nx-ink",
        direction === "rtl" ? "rtl" : "ltr",
      )}
    >
      <a
        href="#nexus-content"
        className="sr-only focus:not-sr-only focus:fixed focus:start-2 focus:top-2 focus:z-tooltip focus:rounded-nx-control focus:bg-nx-accent-fill focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-nx-on-fill focus:shadow-nx-focus focus:outline-none"
      >
        {t("nav.skipToContent")}
      </a>
      <main id="nexus-content" tabIndex={-1} className="min-h-0 flex-1 overflow-auto outline-none">
        {children}
      </main>
    </div>
  );
}
