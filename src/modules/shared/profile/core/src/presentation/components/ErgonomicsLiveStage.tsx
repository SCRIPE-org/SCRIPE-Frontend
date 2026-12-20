"use client";

/**
 * ErgonomicsLiveStage
 *
 * Interactive zero-flicker live preview stage for Relay vNext Theme Modes,
 * High Contrast mode, Font Size Scale, and 3-step Interface Density.
 */
import { useI18n } from "@core/providers/i18n-provider";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@core/ui/card";
import { Badge } from "@core/ui/badge";
import { Layers } from "lucide-react";

/** Props for {@link ErgonomicsLiveStage}. */
interface ErgonomicsLiveStageProps {
  theme: string;
  density: string;
  highContrast: boolean;
  fontSizeScale: string;
}

/** Live preview card illustrating active theme, contrast, font scale, and density settings. */
export function ErgonomicsLiveStage({
  theme,
  density,
  highContrast,
  fontSizeScale,
}: ErgonomicsLiveStageProps) {
  const { t } = useI18n();
  const isCompact = density === "compact";
  const isDefault = density === "default";

  return (
    <Card
      data-testid="ergonomics-live-stage"
      className="border border-nx-line bg-nx-surface hover:border-nx-line-hi transition-colors"
    >
      <CardHeader className="pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 min-w-0">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Layers
              className="h-4 w-4 text-nx-accent shrink-0"
              style={{ minWidth: 16, minHeight: 16 }}
            />
            <CardTitle className="text-sm font-bold text-nx-ink">
              {t("profile.preferences.liveStageTitle")}
            </CardTitle>
          </div>
          <CardDescription className="text-xs text-nx-ink-3 mt-0.5">
            {t("profile.preferences.liveStageDesc")}
          </CardDescription>
        </div>
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <Badge
            variant="outline"
            className="text-[max(11px,0.6875rem)] font-mono border-nx-line bg-nx-raised text-nx-ink-2"
          >
            {theme.toUpperCase()} &bull; {fontSizeScale.toUpperCase()}
          </Badge>
          {highContrast && (
            <Badge
              variant="outline"
              className="text-[max(11px,0.6875rem)] font-mono border-nx-line-hi bg-nx-accent-wash text-nx-accent"
            >
              {t("profile.preferences.highContrastActive")}
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent>
        <div
          className={`rounded-xl border border-nx-line bg-nx-ground transition-all ${
            isCompact ? "p-3 space-y-2" : isDefault ? "p-4 space-y-3" : "p-5 space-y-3.5"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-2">
              <div className="h-7 w-7 rounded-lg bg-nx-accent-fill text-nx-on-fill flex items-center justify-center font-bold text-xs">
                <Layers className="h-3.5 w-3.5" />
              </div>
              <div>
                <span className="text-xs font-bold text-nx-ink block">
                  {t("profile.preferences.stageSampleHeader")}
                </span>
                <span className="text-[max(11px,0.6875rem)] text-nx-ink-3 font-mono">
                  {isCompact
                    ? t("profile.preferences.compactMode")
                    : isDefault
                      ? t("profile.preferences.defaultMode")
                      : t("profile.preferences.comfortableMode")}
                </span>
              </div>
            </div>

            <Badge className="bg-nx-accent-fill text-nx-on-fill text-[max(11px,0.6875rem)] font-bold">
              {t("profile.preferences.livePreviewBadge")}
            </Badge>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="p-2.5 rounded-lg border border-nx-line bg-nx-surface">
              <span className="text-[max(11px,0.6875rem)] text-nx-ink-3 block">
                {t("profile.preferences.stageMetric1Label")}
              </span>
              <span className="text-sm font-bold font-mono text-nx-ink">94.8%</span>
            </div>

            <div className="p-2.5 rounded-lg border border-nx-line bg-nx-surface">
              <span className="text-[max(11px,0.6875rem)] text-nx-ink-3 block">
                {t("profile.preferences.stageMetric2Label")}
              </span>
              <span className="text-sm font-bold font-mono text-nx-accent">$1,450,000</span>
            </div>

            <div className="p-2.5 rounded-lg border border-nx-line bg-nx-surface">
              <span className="text-[max(11px,0.6875rem)] text-nx-ink-3 block">
                {t("profile.preferences.stageMetric3Label")}
              </span>
              <span className="text-sm font-bold font-mono text-success">+20 100 ••• 0199</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
