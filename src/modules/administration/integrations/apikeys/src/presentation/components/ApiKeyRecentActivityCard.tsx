"use client";

import { Activity, ArrowDownLeft, ArrowDownRight } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { resolveIntlLocale } from "@core/common/utils";
import { CellStatusDot, type CellStatusDotTone } from "@core/crud";
import { Button } from "@core/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@core/ui/card";
import { Skeleton } from "@core/ui/skeleton";
import type { ApiKeyRecentActivityItem } from "../../domain/entities/ApiKeyInsights";
import { formatRelativeAge } from "../apiKeyVisualMeta";

interface ApiKeyRecentActivityCardProps {
  items: readonly ApiKeyRecentActivityItem[];
  isLoading: boolean;
  onViewAll?: () => void;
}

function statusTone(code: number): CellStatusDotTone {
  if (code >= 200 && code < 300) return "success";
  if (code >= 300 && code < 500) return "warning";
  return "danger";
}

/**
 * Compact executive Recent Activity card showing the latest API key requests
 * with `<bdi dir="ltr">` method/path/HTTP/latency formatting and a jump to the full log.
 */
export function ApiKeyRecentActivityCard({
  items,
  isLoading,
  onViewAll,
}: ApiKeyRecentActivityCardProps) {
  const { t, language = "en", direction } = useI18n();
  const ViewAllIcon = direction === "rtl" ? ArrowDownLeft : ArrowDownRight;
  const number = new Intl.NumberFormat(resolveIntlLocale(language));

  return (
    <Card className="flex h-full min-w-0 flex-col gap-0 rounded-2xl">
      <CardHeader className="flex-row items-center justify-between gap-2 space-y-0 border-b border-[color:color-mix(in_srgb,var(--nx-line)_60%,transparent)] px-4 py-3 sm:px-5">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold text-nx-ink">
          <Activity
            className="size-4 shrink-0 text-nx-ink-3"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          {t("apikeys.flagship.detail.recentActivity")}
        </CardTitle>
        {onViewAll && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onViewAll}
            className="h-7 gap-1 px-2 text-xs text-nx-ink-2 hover:text-nx-ink"
          >
            {t("apikeys.flagship.detail.viewAll")}
            <ViewAllIcon className="size-3.5" aria-hidden="true" />
          </Button>
        )}
      </CardHeader>
      <CardContent className="px-4 py-3 sm:px-5">
        {isLoading ? (
          <div className="space-y-2.5">
            {Array.from({ length: 4 }, (_, idx) => (
              <Skeleton key={idx} className="h-9 w-full" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <p className="py-6 text-center text-xs text-nx-ink-3">
            {t("apikeys.flagship.detail.recentActivityEmpty")}
          </p>
        ) : (
          <ul className="m-0 list-none divide-y divide-nx-line p-0">
            {items.slice(0, 6).map((item) => {
              const age = formatRelativeAge(item.requestedAt, language);
              return (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 py-2.5 text-xs"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2">
                    <bdi
                      dir="ltr"
                      className="shrink-0 rounded-nx-sm border border-nx-line bg-nx-raised px-1.5 py-0.5 font-mono text-xs font-semibold text-nx-ink-2"
                    >
                      {item.method}
                    </bdi>
                    <bdi
                      dir="ltr"
                      className="min-w-0 truncate font-mono text-xs text-nx-ink"
                      title={item.endpoint}
                    >
                      {item.endpoint}
                    </bdi>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <CellStatusDot
                      label={String(item.statusCode)}
                      tone={statusTone(item.statusCode)}
                    />
                    <span className="inline-flex items-baseline gap-1 font-mono text-xs tabular-nums text-nx-ink-2">
                      <bdi dir="ltr">{number.format(Math.round(item.responseTimeMs))}</bdi>
                      <span>{t("apikeys.stats.milliseconds")}</span>
                    </span>
                    {age && (
                      <span className="hidden text-xs tabular-nums text-nx-ink-3 2xl:inline">
                        {age}
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
