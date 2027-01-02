"use client";

import { MapPin } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";

interface RegionLineProps {
  currency: string;
  /** ISO 3166-1 alpha-2 country, or null when geo-detection was inconclusive. */
  detectedCountry: string | null;
}

/**
 * Displays geo-detected currency & country cleanly without decorative emojis.
 */
export function RegionLine({ currency, detectedCountry }: RegionLineProps) {
  const { t } = useI18n();

  return (
    <p className="plans-sub mt-0 inline-flex items-center gap-1.5 text-[14px]">
      <MapPin size={14} aria-hidden="true" className="text-[var(--lime-text)]" />
      <span>
        {detectedCountry
          ? t("signup.plans.region.line", { currency, country: detectedCountry })
          : t("signup.plans.region.lineNoCountry", { currency })}
      </span>
    </p>
  );
}
