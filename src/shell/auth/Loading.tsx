"use client";

import { useI18n } from "@core/providers/i18n-provider";
import { useTheme } from "@core/providers/theme-provider";
import { AuthCampusBackdrop } from "@modules/auth/core";

/**
 * Auth Campus route-group fallback for `(auth)` surfaces — displays a frosted
 * campus loading indicator over the night/day architectural stage so auth pages
 * never flash flat black while hydrating.
 */
export default function AuthLoading() {
  const { direction, t } = useI18n();
  const { resolvedTheme } = useTheme();
  const loadingLabel = t("common.loading", { defaultValue: "Loading..." });

  return (
    <div
      data-auth-campus=""
      data-theme={resolvedTheme}
      dir={direction}
      className="flex min-h-[100dvh] w-full items-center justify-center p-6"
    >
      <AuthCampusBackdrop scene="lifecycle" />
      <output
        aria-live="polite"
        aria-label={loadingLabel}
        className="auth-campus-panel flex items-center gap-3.5 rounded-2xl px-6 py-4"
      >
        <span className="spinner" aria-hidden="true" />
        <span className="sr-only">{loadingLabel}</span>
        <span className="text-sm font-medium text-[var(--ink2)]" aria-hidden="true">
          {loadingLabel}
        </span>
      </output>
    </div>
  );
}
