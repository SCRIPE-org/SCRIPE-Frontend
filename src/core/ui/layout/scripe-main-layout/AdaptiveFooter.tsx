"use client";

/**
 * AdaptiveFooter — minimal canvas footer strip for Adaptive Shell (`SCRIPE-836`).
 *
 * Rendered only when `settings.showFooter` is enabled. Sits cleanly at the foot of
 * `.canvas` without overlapping the pinned sidebar footer card or introducing Legacy Nexus
 * dependencies.
 */

import { useState } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { useTenantBranding } from "@core/providers/tenant-branding-provider";

export function AdaptiveFooter() {
  const { t } = useI18n();
  const { appName } = useTenantBranding();
  const [year] = useState(() => new Date().getFullYear());

  return (
    <footer
      data-testid="adaptive-footer"
      className="mt-6 flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-t border-nx-line pt-3 text-[11px] text-nx-ink-3"
    >
      <span className="min-w-0 truncate">
        © {year} <bdi>{appName}</bdi>. {t("common.all_rights_reserved")}
      </span>
      <span className="shrink-0 rounded-full border border-nx-line bg-nx-raised px-2 py-0.5 text-[max(11px,0.6875rem)] font-semibold tracking-wide text-nx-ink-2">
        <bdi dir="ltr">{t("app.version")}</bdi>
      </span>
    </footer>
  );
}
