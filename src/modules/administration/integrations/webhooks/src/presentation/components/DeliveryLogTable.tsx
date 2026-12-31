// FILE-EXCEPTION: file length
/**
 * DeliveryLogTable
 *
 * Paginated table for webhook delivery attempt history.
 * Shows event type, status, HTTP code, latency, timestamp, and expandable
 * payload, request headers, and response inspector.
 */
"use client";

import { useState, Fragment } from "react";
import { webhookEventLabel } from "../webhookEventLabel";
import { useI18n } from "@core/providers/i18n-provider";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@core/ui/card";
import { Skeleton } from "@core/ui/skeleton";
import { EmptyState } from "@core/ui/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@core/ui/table";
import type { WebhookDeliveryLog, DeliveryStatus } from "../../domain/entities/Webhook";
import { ChevronDown, ChevronUp, Clock } from "lucide-react";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationPrevious,
  PaginationNext,
} from "@core/ui/pagination";
import { cn } from "@core/common/utils";
import { CellDate, CellNumeric, CellStatusDot, type CellStatusDotTone } from "@core/crud";

const DELIVERY_STATUS_META: Record<DeliveryStatus, { labelKey: string; tone: CellStatusDotTone }> =
  {
    Pending: { labelKey: "webhooks.deliveryStatus.pending", tone: "neutral" },
    Delivered: { labelKey: "webhooks.deliveryStatus.delivered", tone: "success" },
    Retrying: { labelKey: "webhooks.deliveryStatus.retrying", tone: "warning" },
    DeadLettered: { labelKey: "webhooks.deliveryStatus.deadLettered", tone: "danger" },
    Failed: { labelKey: "webhooks.status.failed", tone: "danger" },
  };

function formatJsonOrRaw(raw: string): string {
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return raw;
  }
}

interface DeliveryLogTableProps {
  logs: WebhookDeliveryLog[];
  page: number;
  pageSize: number;
  totalCount: number;
  onPageChange: (page: number) => void;
  filter: "all" | "success" | "failed";
  onFilterChange: (filter: "all" | "success" | "failed") => void;
  isLoading: boolean;
}

/**
 * Presentation UI component rendering the delivery log table and attempt inspector.
 */
export function DeliveryLogTable({
  logs,
  page,
  pageSize,
  totalCount,
  onPageChange,
  filter,
  onFilterChange,
  isLoading,
}: DeliveryLogTableProps) {
  const { t } = useI18n();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const totalPages = Math.ceil(totalCount / pageSize);

  const toggleExpand = (id: string) => setExpandedId((prev) => (prev === id ? null : id));

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 space-y-0 pb-4">
        <CardTitle className="text-base">
          {t("webhooks.deliveryLog")}
          {totalCount > 0 && (
            <span className="ms-2 text-sm font-normal tabular-nums text-nx-ink-2">
              ({totalCount})
            </span>
          )}
        </CardTitle>

        {/* Neutral Nexus segmented filter control */}
        <fieldset
          aria-label={t("webhooks.filterByStatus")}
          className="inline-flex min-w-0 items-center gap-0.5 rounded-nx-md border border-nx-line bg-nx-ground p-0.5"
        >
          {(["all", "success", "failed"] as const).map((f) => {
            const active = filter === f;
            return (
              <Button
                key={f}
                type="button"
                variant="ghost"
                size="sm"
                aria-pressed={active}
                className={cn(
                  "h-7 px-2.5 text-xs",
                  active
                    ? "border border-nx-line-hi bg-nx-raised font-semibold text-nx-ink"
                    : "border border-transparent text-nx-ink-2 hover:text-nx-ink",
                )}
                onClick={() => {
                  onFilterChange(f);
                  onPageChange(1);
                }}
              >
                {f === "all"
                  ? t("common.all")
                  : f === "success"
                    ? t("webhooks.status.success")
                    : t("webhooks.status.failed")}
              </Button>
            );
          })}
        </fieldset>
      </CardHeader>

      <CardContent className="p-0">
        {/* Loading state */}
        {isLoading && (
          <div className="space-y-3 border-t border-nx-line p-6">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-14 w-full rounded-nx-md" />
            ))}
          </div>
        )}

        {/* Empty state */}
        {!isLoading && logs.length === 0 && (
          <div className="border-t border-nx-line px-6 py-10">
            <EmptyState
              bare
              icon={Clock}
              title={t("webhooks.noDeliveries")}
              description={t("webhooks.noDeliveriesDesc")}
            />
          </div>
        )}

        {/* Flush table */}
        {!isLoading && logs.length > 0 && (
          <div className="overflow-x-auto border-t border-nx-line">
            <Table>
              <TableHeader className="bg-[color:color-mix(in_srgb,var(--nx-raised)_60%,var(--nx-surface))]">
                <TableRow className="border-b border-nx-line bg-[color:color-mix(in_srgb,var(--nx-raised)_60%,var(--nx-surface))] hover:bg-[color:color-mix(in_srgb,var(--nx-raised)_60%,var(--nx-surface))]">
                  <TableHead className="w-10" />
                  <TableHead>{t("webhooks.eventType")}</TableHead>
                  <TableHead>{t("webhooks.statusLabel")}</TableHead>
                  <TableHead variant="numeric">{t("webhooks.httpCode")}</TableHead>
                  <TableHead variant="numeric">{t("webhooks.attempt")}</TableHead>
                  <TableHead variant="numeric">{t("webhooks.latency")}</TableHead>
                  <TableHead>{t("webhooks.timestamp")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map((log) => {
                  const isExpanded = expandedId === log.id;
                  const eventLabel = webhookEventLabel(t, log.eventType);
                  const statusMeta = log.status
                    ? (DELIVERY_STATUS_META[log.status] ?? DELIVERY_STATUS_META.Pending)
                    : null;

                  return (
                    <Fragment key={log.id}>
                      <TableRow className="border-b border-nx-line last:border-b-0">
                        <TableCell className="w-10 pe-0">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-expanded={isExpanded}
                            aria-label={`${eventLabel} (${log.httpStatusCode})`}
                            onClick={() => toggleExpand(log.id)}
                            className="size-8"
                          >
                            {isExpanded ? (
                              <ChevronUp
                                className="size-4 text-nx-ink-3"
                                strokeWidth={1.75}
                                aria-hidden="true"
                              />
                            ) : (
                              <ChevronDown
                                className="size-4 text-nx-ink-3"
                                strokeWidth={1.75}
                                aria-hidden="true"
                              />
                            )}
                          </Button>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm font-medium text-nx-ink">{eventLabel}</div>
                          <bdi dir="ltr" className="font-mono text-xs text-nx-ink-3">
                            {log.eventType}
                          </bdi>
                        </TableCell>
                        <TableCell>
                          {statusMeta ? (
                            <CellStatusDot
                              label={t(statusMeta.labelKey)}
                              tone={statusMeta.tone}
                              className="leading-normal [&>span:last-child]:py-0.5"
                            />
                          ) : log.isSuccess ? (
                            <CellStatusDot
                              label={t("webhooks.status.success")}
                              tone="success"
                              className="leading-normal [&>span:last-child]:py-0.5"
                            />
                          ) : (
                            <CellStatusDot
                              label={t("webhooks.status.failed")}
                              tone="danger"
                              className="leading-normal [&>span:last-child]:py-0.5"
                            />
                          )}
                        </TableCell>
                        <TableCell variant="numeric">
                          <Badge
                            variant="outline"
                            dir="ltr"
                            className={cn(
                              "py-0.5 font-mono text-xs tabular-nums leading-normal",
                              log.httpStatusCode >= 200 && log.httpStatusCode < 300
                                ? "text-success"
                                : log.httpStatusCode >= 400
                                  ? "text-destructive"
                                  : "text-warning",
                            )}
                          >
                            {log.httpStatusCode}
                          </Badge>
                        </TableCell>
                        <TableCell variant="numeric" className="tabular-nums text-nx-ink-2">
                          <bdi dir="ltr">
                            {log.attemptNumber}
                            {log.maxAttempts ? `/${log.maxAttempts}` : ""}
                          </bdi>
                        </TableCell>
                        <TableCell variant="numeric">
                          <bdi dir="ltr">
                            <CellNumeric
                              value={Math.round(log.latencyMs)}
                              suffix="ms"
                              tone={
                                log.latencyMs < 500
                                  ? "positive"
                                  : log.latencyMs < 2000
                                    ? "default"
                                    : "negative"
                              }
                            />
                          </bdi>
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <CellDate value={log.createdAt} format="datetime" muted />
                        </TableCell>
                      </TableRow>

                      {/* Expanded attempt inspector */}
                      {isExpanded && (
                        <TableRow className="border-b border-nx-line bg-nx-hover hover:bg-nx-hover">
                          <TableCell colSpan={7} className="p-0">
                            <div className="space-y-4 border-t border-nx-line p-5">
                              {/* Delivery metadata */}
                              <div className="flex flex-wrap items-center gap-4 text-xs text-nx-ink-3">
                                {log.eventDeliveryId && (
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-medium">{t("webhooks.deliveryId")}:</span>
                                    <code
                                      dir="ltr"
                                      className="rounded-nx-sm border border-nx-line bg-nx-raised px-1.5 py-0.5 font-mono text-xs text-nx-ink"
                                    >
                                      {log.eventDeliveryId}
                                    </code>
                                  </div>
                                )}
                                {log.nextRetryAt && (
                                  <div className="flex items-center gap-1.5">
                                    <Clock
                                      className="size-3.5"
                                      strokeWidth={1.75}
                                      aria-hidden="true"
                                    />
                                    <span>{t("webhooks.nextRetry")}:</span>
                                    <CellDate value={log.nextRetryAt} format="datetime" muted />
                                  </div>
                                )}
                              </div>

                              {/* Error message */}
                              {log.errorMessage && (
                                <div>
                                  <p className="mb-1 text-xs font-medium text-destructive">
                                    {t("webhooks.errorMessage")}
                                  </p>
                                  <pre
                                    dir="ltr"
                                    className="max-h-40 overflow-auto whitespace-pre-wrap break-all rounded-nx-md border border-destructive/30 bg-destructive/10 p-3 text-left font-mono text-xs text-destructive"
                                  >
                                    {log.errorMessage}
                                  </pre>
                                </div>
                              )}

                              {/* Request URL */}
                              <div>
                                <p className="mb-1 text-xs font-medium text-nx-ink-3">
                                  {t("webhooks.requestUrl")}
                                </p>
                                <code
                                  dir="ltr"
                                  className="block break-all rounded-nx-sm border border-nx-line bg-nx-raised px-2.5 py-1.5 text-left font-mono text-xs text-nx-ink"
                                >
                                  {log.requestUrl}
                                </code>
                              </div>

                              {/* Request Headers */}
                              {log.requestHeaders && (
                                <div>
                                  <p className="mb-1 text-xs font-medium text-nx-ink-3">
                                    {t("webhooks.requestHeaders")}
                                  </p>
                                  <pre
                                    dir="ltr"
                                    className="max-h-48 overflow-auto whitespace-pre-wrap break-all rounded-nx-md border border-nx-line bg-nx-raised p-3 text-left font-mono text-xs text-nx-ink"
                                  >
                                    {formatJsonOrRaw(log.requestHeaders)}
                                  </pre>
                                </div>
                              )}

                              {/* Payload */}
                              {log.payloadJson && (
                                <div>
                                  <p className="mb-1 text-xs font-medium text-nx-ink-3">
                                    {t("webhooks.payload")}
                                  </p>
                                  <pre
                                    dir="ltr"
                                    className="max-h-60 overflow-auto whitespace-pre-wrap break-all rounded-nx-md border border-nx-line bg-nx-raised p-3 text-left font-mono text-xs text-nx-ink"
                                  >
                                    {formatJsonOrRaw(log.payloadJson)}
                                  </pre>
                                </div>
                              )}

                              {/* Response body */}
                              {log.responseBody && (
                                <div>
                                  <p className="mb-1 text-xs font-medium text-nx-ink-3">
                                    {t("webhooks.responseBody")}
                                  </p>
                                  <pre
                                    dir="ltr"
                                    className="max-h-60 overflow-auto whitespace-pre-wrap break-all rounded-nx-md border border-nx-line bg-nx-raised p-3 text-left font-mono text-xs text-nx-ink"
                                  >
                                    {log.responseBody}
                                  </pre>
                                </div>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </Fragment>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-nx-line px-4 py-3">
            <p className="text-xs tabular-nums text-nx-ink-3">
              {t("common.page")} {page} / {totalPages}
            </p>
            <Pagination className="mx-0 w-auto justify-end">
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    href="#"
                    aria-disabled={page <= 1 || undefined}
                    tabIndex={page <= 1 ? -1 : undefined}
                    className={cn("h-8", page <= 1 && "pointer-events-none opacity-50")}
                    onClick={(e) => {
                      e.preventDefault();
                      onPageChange(page - 1);
                    }}
                  />
                </PaginationItem>
                <PaginationItem>
                  <PaginationNext
                    href="#"
                    aria-disabled={page >= totalPages || undefined}
                    tabIndex={page >= totalPages ? -1 : undefined}
                    className={cn("h-8", page >= totalPages && "pointer-events-none opacity-50")}
                    onClick={(e) => {
                      e.preventDefault();
                      onPageChange(page + 1);
                    }}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
