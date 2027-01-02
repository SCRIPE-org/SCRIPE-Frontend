// FILE-EXCEPTION: file length
/**
 * DeadLetterQueue
 *
 * Management view for dead-lettered webhook deliveries.
 * Shows failed deliveries with inactive-endpoint replay gating (HTTP 409 parity)
 * and single/bulk replay actions.
 */
"use client";

import { useId, useState, Fragment } from "react";
import { webhookEventLabel } from "../webhookEventLabel";
import { useI18n } from "@core/providers/i18n-provider";
import { Alert, AlertDescription, AlertTitle } from "@core/ui/alert";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@core/ui/card";
import { Skeleton } from "@core/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@core/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@core/ui/alert-dialog";
import type { WebhookDeliveryLog } from "../../domain/entities/Webhook";
import {
  AlertOctagon,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Inbox,
  RotateCcw,
} from "lucide-react";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationPrevious,
  PaginationNext,
} from "@core/ui/pagination";
import { cn } from "@core/common/utils";
import { EmptyState } from "@core/ui/empty-state";
import { CellDate, CellStatusDot } from "@core/crud";

function formatJsonOrRaw(raw: string): string {
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return raw;
  }
}

interface DeadLetterQueueProps {
  logs: WebhookDeliveryLog[];
  page: number;
  pageSize: number;
  totalCount: number;
  onPageChange: (page: number) => void;
  onReplay: (logId: string) => void;
  onReplayAll: () => void;
  isReplaying: boolean;
  isReplayingAll: boolean;
  isLoading: boolean;
  /** Gates Replay/Replay All — mirrors the backend's webhooks.update requirement. */
  canReplay: boolean;
  /** Matches backend W5 409 guard: replay requires an active endpoint. */
  isWebhookActive: boolean;
  onActivate?: () => void;
  isActivating?: boolean;
}

/**
 * Presentation UI component rendering the inactive-aware dead letter queue.
 */
export function DeadLetterQueue({
  logs,
  page,
  pageSize,
  totalCount,
  onPageChange,
  onReplay,
  onReplayAll,
  isReplaying,
  isReplayingAll,
  isLoading,
  canReplay,
  isWebhookActive,
  onActivate,
  isActivating = false,
}: DeadLetterQueueProps) {
  const { t } = useI18n();
  const inactiveWarningId = useId();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [replayAllDialogOpen, setReplayAllDialogOpen] = useState(false);
  const totalPages = Math.ceil(totalCount / pageSize);
  const replayBlockedByInactive = !isWebhookActive && totalCount > 0;

  const toggleExpand = (id: string) => setExpandedId((prev) => (prev === id ? null : id));

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3 space-y-0 pb-4">
        <div>
          <CardTitle className="flex items-center gap-2 text-base">
            <AlertOctagon
              className="size-4 text-destructive"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            {t("webhooks.deadLetters.title")}
            {totalCount > 0 && (
              <Badge
                variant="destructive"
                className="ms-1 h-5 min-w-[20px] px-1.5 py-0.5 text-xs tabular-nums leading-normal"
              >
                {totalCount}
              </Badge>
            )}
          </CardTitle>
          <CardDescription className="mt-1">
            {t("webhooks.deadLetters.description")}
          </CardDescription>
        </div>

        {/* Replay All Button */}
        {totalCount > 0 && canReplay && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1.5"
            aria-describedby={replayBlockedByInactive ? inactiveWarningId : undefined}
            onClick={() => setReplayAllDialogOpen(true)}
            disabled={isReplayingAll || !isWebhookActive}
            loading={isReplayingAll}
          >
            {!isReplayingAll && (
              <RotateCcw className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
            )}
            {isReplayingAll
              ? t("webhooks.deadLetters.replaying")
              : t("webhooks.deadLetters.replayAll")}
          </Button>
        )}
      </CardHeader>

      <CardContent className="p-0">
        {replayBlockedByInactive && (
          <div className="px-6 pb-4">
            <Alert id={inactiveWarningId} variant="warning">
              <AlertTriangle aria-hidden="true" />
              <AlertTitle>{t("webhooks.deadLetters.inactiveWarningTitle")}</AlertTitle>
              <AlertDescription className="space-y-2.5">
                <p>{t("webhooks.deadLetters.inactiveWarning")}</p>
                {canReplay && onActivate && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={onActivate}
                    loading={isActivating}
                    disabled={isActivating}
                  >
                    {t("webhooks.deadLetters.activateToReplay")}
                  </Button>
                )}
              </AlertDescription>
            </Alert>
          </div>
        )}

        {/* Loading state */}
        {isLoading && (
          <div className="space-y-3 border-t border-nx-line p-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-14 w-full rounded-nx-md" />
            ))}
          </div>
        )}

        {/* Empty state */}
        {!isLoading && logs.length === 0 && (
          <div className="border-t border-nx-line px-6 py-10">
            <EmptyState
              bare
              icon={Inbox}
              title={t("webhooks.deadLetters.empty")}
              description={t("webhooks.deadLetters.emptyDesc")}
            />
          </div>
        )}

        {/* Flush table */}
        {!isLoading && logs.length > 0 && (
          <>
            <div className="overflow-x-auto border-t border-nx-line">
              <Table>
                <TableHeader className="bg-[color:color-mix(in_srgb,var(--nx-raised)_60%,var(--nx-surface))]">
                  <TableRow className="border-b border-nx-line bg-[color:color-mix(in_srgb,var(--nx-raised)_60%,var(--nx-surface))] hover:bg-[color:color-mix(in_srgb,var(--nx-raised)_60%,var(--nx-surface))]">
                    <TableHead className="w-10" />
                    <TableHead>{t("webhooks.eventType")}</TableHead>
                    <TableHead variant="numeric">{t("webhooks.httpCode")}</TableHead>
                    <TableHead variant="numeric">{t("webhooks.attempt")}</TableHead>
                    <TableHead>{t("webhooks.errorMessage")}</TableHead>
                    <TableHead>{t("webhooks.timestamp")}</TableHead>
                    <TableHead className="w-[110px] text-center">{t("common.actions")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {logs.map((log) => {
                    const isExpanded = expandedId === log.id;
                    const eventLabel = webhookEventLabel(t, log.eventType);

                    return (
                      <Fragment key={log.id}>
                        <TableRow className="border-b border-nx-line last:border-b-0">
                          <TableCell className="w-10 pe-0">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              aria-expanded={isExpanded}
                              aria-label={`${eventLabel} (${log.httpStatusCode || t("webhooks.notAvailable")})`}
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
                          <TableCell variant="numeric">
                            <div className="flex justify-end">
                              <CellStatusDot
                                label={String(log.httpStatusCode || t("webhooks.notAvailable"))}
                                tone="danger"
                                className="leading-normal [&>span:last-child]:py-0.5"
                              />
                            </div>
                          </TableCell>
                          <TableCell variant="numeric" className="tabular-nums text-nx-ink-2">
                            <bdi dir="ltr">
                              {log.attemptNumber}/{log.maxAttempts}
                            </bdi>
                          </TableCell>
                          <TableCell>
                            <span className="block max-w-[220px] truncate text-sm text-destructive">
                              {log.errorMessage || "—"}
                            </span>
                          </TableCell>
                          <TableCell className="whitespace-nowrap">
                            <CellDate value={log.createdAt} format="datetime" muted />
                          </TableCell>
                          <TableCell className="text-center">
                            {canReplay && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-7 gap-1 text-xs"
                                aria-describedby={
                                  replayBlockedByInactive ? inactiveWarningId : undefined
                                }
                                onClick={() => onReplay(log.id)}
                                disabled={isReplaying || !isWebhookActive}
                              >
                                <RotateCcw
                                  className="size-3"
                                  strokeWidth={1.75}
                                  aria-hidden="true"
                                />
                                {t("webhooks.deadLetters.replay")}
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>

                        {/* Expanded row: payload + response details */}
                        {isExpanded && (
                          <TableRow className="border-b border-nx-line bg-nx-hover hover:bg-nx-hover">
                            <TableCell colSpan={7} className="p-0">
                              <div className="space-y-3 border-t border-nx-line p-5">
                                <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                                  <div>
                                    <p className="mb-1.5 text-xs font-medium text-nx-ink-3">
                                      {t("webhooks.payload")}
                                    </p>
                                    <pre
                                      dir="ltr"
                                      className="max-h-[200px] overflow-auto whitespace-pre-wrap break-all rounded-nx-md border border-nx-line bg-nx-raised p-3 text-left font-mono text-xs text-nx-ink"
                                    >
                                      {formatJsonOrRaw(log.payloadJson)}
                                    </pre>
                                  </div>

                                  <div>
                                    <p className="mb-1.5 text-xs font-medium text-nx-ink-3">
                                      {t("webhooks.responseOrError")}
                                    </p>
                                    <pre
                                      dir="ltr"
                                      className="max-h-[200px] overflow-auto whitespace-pre-wrap break-all rounded-nx-md border border-destructive/30 bg-destructive/10 p-3 text-left font-mono text-xs text-destructive"
                                    >
                                      {log.errorMessage ||
                                        log.responseBody ||
                                        t("webhooks.deadLetters.noResponseCaptured")}
                                    </pre>
                                  </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-2 text-xs text-nx-ink-3">
                                  <span className="font-medium">{t("webhooks.deliveryId")}:</span>
                                  <code
                                    dir="ltr"
                                    className="rounded-nx-sm border border-nx-line bg-nx-raised px-1.5 py-0.5 font-mono text-xs text-nx-ink"
                                  >
                                    {log.eventDeliveryId}
                                  </code>
                                </div>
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

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-nx-line px-4 py-3">
                <p className="text-xs tabular-nums text-nx-ink-3">
                  {t("webhooks.deadLetters.pageOfTotal", { page, totalPages, totalCount })}
                </p>
                <Pagination className="mx-0 w-auto justify-end">
                  <PaginationContent>
                    <PaginationItem>
                      <PaginationPrevious
                        href="#"
                        aria-disabled={page <= 1 || undefined}
                        tabIndex={page <= 1 ? -1 : undefined}
                        className={cn("h-7", page <= 1 && "pointer-events-none opacity-50")}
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
                        className={cn(
                          "h-7",
                          page >= totalPages && "pointer-events-none opacity-50",
                        )}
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
          </>
        )}
      </CardContent>

      {/* Replay All Confirmation */}
      <AlertDialog open={replayAllDialogOpen} onOpenChange={setReplayAllDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle
                className="size-5 text-warning"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              {t("webhooks.deadLetters.replayAllTitle")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t("webhooks.deadLetters.replayAllDesc", { count: totalCount })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                onReplayAll();
                setReplayAllDialogOpen(false);
              }}
            >
              <RotateCcw className="me-1.5 size-4" strokeWidth={1.75} aria-hidden="true" />
              {t("webhooks.deadLetters.confirmReplayAll")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
