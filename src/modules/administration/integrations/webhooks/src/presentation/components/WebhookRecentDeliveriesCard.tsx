/**
 * Live cross-endpoint recent deliveries card for the Webhooks Command Center
 * (`Recent Deliveries` below Endpoints, plus full-width `Deliveries` & `Failed Events` tabs).
 * Strictly omits signing secrets, raw payloads, and unredacted request headers.
 */
"use client";

import { ArrowLeft, ArrowRight, RefreshCw } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import Link from "@core/routing/link";
import { Button } from "@core/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@core/ui/card";
import { Skeleton } from "@core/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@core/ui/table";
import type { WebhookRecentDeliveryItem } from "../../domain/entities/Webhook";
import type { RecentDeliveryStatusFilter } from "../../domain/interfaces/IWebhookService";
import { webhookEventLabel } from "../webhookEventLabel";
import { formatLatencyDisplay, formatRelativeTimeCompact } from "../webhookVisualMeta";
import { DeliveryStatusBadge } from "./DeliveryStatusBadge";

interface WebhookRecentDeliveriesCardProps {
  items: WebhookRecentDeliveryItem[];
  isLoading: boolean;
  isUnavailable: boolean;
  statusFilter: RecentDeliveryStatusFilter;
  onStatusFilterChange?: (next: RecentDeliveryStatusFilter) => void;
  showFilterToggle?: boolean;
  showViewAll?: boolean;
  onViewAll?: () => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  maxRows?: number;
  titleKey?: string;
  subtitleKey?: string;
  isNameRestricted?: boolean;
  isUrlRestricted?: boolean;
  isEventsRestricted?: boolean;
}

export function WebhookRecentDeliveriesCard({
  items,
  isLoading,
  isUnavailable,
  statusFilter,
  onStatusFilterChange,
  showFilterToggle = true,
  showViewAll = false,
  onViewAll,
  onRefresh,
  isRefreshing = false,
  maxRows = 6,
  titleKey = "webhooks.flagship.commandCenter.recentDeliveriesTitle",
  subtitleKey = "webhooks.flagship.commandCenter.recentDeliveriesSubtitle",
  isNameRestricted = false,
  isUrlRestricted = false,
  isEventsRestricted = false,
}: WebhookRecentDeliveriesCardProps) {
  const { t, language, direction } = useI18n();
  const ArrowIcon = direction === "rtl" ? ArrowLeft : ArrowRight;
  const restrictedLabel = t("webhooks.flagship.posture.restricted");
  const rows = items.slice(0, maxRows);

  return (
    <Card className="min-w-0 overflow-hidden rounded-2xl">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 space-y-0 pb-3">
        <div className="min-w-0">
          <CardTitle className="text-base font-semibold text-nx-ink">{t(titleKey)}</CardTitle>
          <CardDescription className="mt-0.5 text-xs text-nx-ink-3">
            {t(subtitleKey)}
          </CardDescription>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {showFilterToggle && onStatusFilterChange && (
            <fieldset
              aria-label={t("webhooks.flagship.commandCenter.recentDeliveriesTitle")}
              className="m-0 inline-flex items-center gap-1 rounded-xl border border-[color:color-mix(in_srgb,var(--nx-line)_70%,transparent)] bg-[color:color-mix(in_srgb,var(--nx-raised)_65%,var(--nx-surface))] p-0.5"
            >
              <Button
                type="button"
                variant={statusFilter === "all" ? "secondary" : "ghost"}
                size="sm"
                aria-pressed={statusFilter === "all"}
                className="h-7 rounded-lg px-2.5 text-xs"
                onClick={() => onStatusFilterChange("all")}
              >
                {t("webhooks.flagship.commandCenter.allDeliveries")}
              </Button>
              <Button
                type="button"
                variant={statusFilter === "failed" ? "secondary" : "ghost"}
                size="sm"
                aria-pressed={statusFilter === "failed"}
                className="h-7 rounded-lg px-2.5 text-xs"
                onClick={() => onStatusFilterChange("failed")}
              >
                {t("webhooks.flagship.commandCenter.failedOnly")}
              </Button>
              <Button
                type="button"
                variant={statusFilter === "retrying" ? "secondary" : "ghost"}
                size="sm"
                aria-pressed={statusFilter === "retrying"}
                className="h-7 rounded-lg px-2.5 text-xs"
                onClick={() => onStatusFilterChange("retrying")}
              >
                {t("webhooks.deliveryStatus.retrying")}
              </Button>
            </fieldset>
          )}
          {onRefresh && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={t("common.refresh")}
              className="size-8"
              onClick={onRefresh}
              disabled={isRefreshing}
            >
              <RefreshCw
                className={isRefreshing ? "size-3.5 animate-spin" : "size-3.5"}
                aria-hidden="true"
              />
            </Button>
          )}
          {showViewAll && onViewAll && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 gap-1 px-2 text-xs text-nx-ink-2 hover:text-nx-ink"
              onClick={onViewAll}
            >
              <span>{t("webhooks.flagship.commandCenter.viewAll")}</span>
              <ArrowIcon className="size-3.5" aria-hidden="true" />
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        {isLoading ? (
          <div className="space-y-2 py-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-9 w-full rounded-lg" />
            ))}
          </div>
        ) : isUnavailable ? (
          <div className="flex h-28 items-center justify-center rounded-xl border border-dashed border-nx-line px-4 text-center text-xs text-nx-ink-3">
            {t("webhooks.flagship.commandCenter.unavailableDeliveries")}
          </div>
        ) : rows.length === 0 ? (
          <div className="flex h-24 items-center justify-center rounded-xl border border-dashed border-nx-line px-4 text-center text-xs text-nx-ink-3">
            {t("webhooks.flagship.commandCenter.emptyDeliveries")}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-[color:color-mix(in_srgb,var(--nx-line)_65%,transparent)]">
                  <TableHead className="whitespace-nowrap text-xs">
                    {t("webhooks.flagship.recentTable.time")}
                  </TableHead>
                  <TableHead className="whitespace-nowrap text-xs">
                    {t("webhooks.flagship.recentTable.endpoint")}
                  </TableHead>
                  <TableHead className="whitespace-nowrap text-xs">
                    {t("webhooks.flagship.recentTable.event")}
                  </TableHead>
                  <TableHead className="whitespace-nowrap text-xs">
                    {t("webhooks.flagship.recentTable.status")}
                  </TableHead>
                  <TableHead className="whitespace-nowrap text-xs">
                    {t("webhooks.flagship.recentTable.http")}
                  </TableHead>
                  <TableHead className="whitespace-nowrap text-xs">
                    {t("webhooks.flagship.recentTable.attempts")}
                  </TableHead>
                  <TableHead className="whitespace-nowrap text-end text-xs">
                    {t("webhooks.flagship.recentTable.duration")}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow
                    key={row.id}
                    className="border-[color:color-mix(in_srgb,var(--nx-line)_50%,transparent)]"
                  >
                    <TableCell className="whitespace-nowrap text-xs text-nx-ink-2 tabular-nums">
                      {formatRelativeTimeCompact(row.createdAt, language)}
                    </TableCell>
                    <TableCell className="max-w-[160px] truncate text-xs font-medium text-nx-ink">
                      {(() => {
                        const label =
                          (!isNameRestricted ? row.endpointName : null) ||
                          (!isUrlRestricted ? row.endpointUrlHost : null) ||
                          (isNameRestricted && isUrlRestricted ? restrictedLabel : "—");
                        return row.subscriptionId ? (
                          <Link
                            href={`/integrations/webhooks/${row.subscriptionId}`}
                            className="truncate hover:underline"
                          >
                            <bdi>{label}</bdi>
                          </Link>
                        ) : (
                          <bdi>{label}</bdi>
                        );
                      })()}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {isEventsRestricted ? (
                        <span className="text-xs text-nx-ink-3">{restrictedLabel}</span>
                      ) : (
                        <bdi
                          dir="ltr"
                          className="inline-block max-w-[180px] truncate rounded-md bg-[color:color-mix(in_srgb,var(--nx-raised)_85%,var(--nx-surface))] px-2 py-0.5 font-mono text-xs text-nx-ink-2"
                          title={webhookEventLabel(t, row.eventType)}
                        >
                          {row.eventType}
                        </bdi>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <DeliveryStatusBadge status={row.status} />
                    </TableCell>
                    <TableCell className="whitespace-nowrap font-mono text-xs text-nx-ink-2 tabular-nums">
                      <bdi dir="ltr">{row.httpStatusCode > 0 ? row.httpStatusCode : "—"}</bdi>
                    </TableCell>
                    <TableCell className="whitespace-nowrap font-mono text-xs text-nx-ink-2 tabular-nums">
                      <bdi dir="ltr">
                        {row.attemptNumber} / {row.maxAttempts}
                      </bdi>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-end font-mono text-xs text-nx-ink-2 tabular-nums">
                      <bdi dir="ltr">{formatLatencyDisplay(row.latencyMs, t)}</bdi>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
