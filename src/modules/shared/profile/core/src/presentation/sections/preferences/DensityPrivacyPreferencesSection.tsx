"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@core/ui/card";
import { Button } from "@core/ui/button";
import type { UiDensity } from "../../utils/preferences-ergonomics.utils";
import { LayoutGrid } from "lucide-react";

/**
 * Props for DensityPrivacyPreferencesSection.
 */
export interface DensityPrivacyPreferencesSectionProps {
  t: (key: string, params?: Record<string, string | number>) => string;
  density: UiDensity;
  onDensityChange: (mode: UiDensity) => void;
}

/**
 * Canonical 3-step UI spacing density selector card (`comfortable`, `default`, `compact`).
 */
export function DensityPrivacyPreferencesSection({
  t,
  density,
  onDensityChange,
}: DensityPrivacyPreferencesSectionProps) {
  return (
    <Card className="border border-nx-line bg-nx-surface hover:border-nx-line-hi transition-colors min-w-0">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <LayoutGrid className="h-4 w-4 text-nx-accent shrink-0" aria-hidden="true" />
          <CardTitle className="text-sm font-bold text-nx-ink">
            {t("profile.preferences.densityTitle")}
          </CardTitle>
        </div>
        <CardDescription className="text-xs text-nx-ink-3">
          {t("profile.preferences.densityDesc")}
        </CardDescription>
      </CardHeader>
      <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 min-w-0">
        {(["comfortable", "default", "compact"] as UiDensity[]).map((mode) => (
          <Button
            key={mode}
            type="button"
            variant={density === mode ? "default" : "outline"}
            size="sm"
            aria-pressed={density === mode}
            onClick={() => onDensityChange(mode)}
            data-testid={`density-${mode}`}
            className="min-h-9 min-w-0 px-2.5 py-1.5 text-xs font-semibold"
          >
            <span className="truncate">
              {mode === "comfortable"
                ? t("profile.preferences.comfortableMode")
                : mode === "default"
                  ? t("profile.preferences.defaultMode")
                  : t("profile.preferences.compactMode")}
            </span>
          </Button>
        ))}
      </CardContent>
    </Card>
  );
}
