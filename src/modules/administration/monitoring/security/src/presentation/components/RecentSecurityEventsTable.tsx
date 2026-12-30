"use client";

import React, { memo } from "react";
import Link from "@core/routing/link";
import { useI18n } from "@core/providers/i18n-provider";
import { cn } from "@core/common/utils";
import { CellDate, CellStatusDot } from "@core/crud";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@core/ui/card";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { SectionState } from "@core/ui/section-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@core/ui/table";
import { Shield, Eye, ExternalLink } from "lucide-react";
import type { SecurityChange } from "../../domain/entities/SecurityEntities";

interface RecentSecurityEventsTableProps {
  events: SecurityChange[];
  isLoading: boolean;
  onSelectEvent: (event: SecurityChange) => void;
  onRetry?: () => void;
  cardClasses?: string;
}

const EVENT_TYPE_BADGE_VARIANTS: Record<
  string,
  "destructive" | "warning" | "success" | "secondary" | "outline"
> = {
  LoginSuccess: "success",
  LoginFailed: "destructive",
  AccountLocked: "destructive",
  AccessDenied: "warning",
  PrivilegeEscalationAttempt: "destructive",
  PrivilegeEscalation: "destructive",
  SessionRevoked: "secondary",
  PasswordReset: "outline",
};

/**
 * RecentSecurityEventsTable
 */
export const RecentSecurityEventsTable = memo(function RecentSecurityEventsTable({
  events,
  isLoading,
  onSelectEvent,
  onRetry,
  cardClasses,
}: RecentSecurityEventsTableProps) {
  const { t } = useI18n();

  return (
    <Card
      className={cn("flex h-full flex-col border-nx-line bg-nx-surface text-nx-ink", cardClasses)}
    >
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="rounded-nx-md border border-[color:color-mix(in_srgb,var(--nx-accent)_30%,transparent)] bg-nx-accent-wash p-1.5 text-nx-accent">
              <Shield className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <CardTitle className="text-base font-semibold text-nx-ink">
                {t("security.events.title") || "Recent Security Events"}
              </CardTitle>
              <CardDescription className="text-xs text-nx-ink-3">
                {t("security.events.subtitle") ||
                  "Audit events, authentication attempts and security state mutations"}
              </CardDescription>
            </div>
          </div>

          <Link
            href="/audit"
            className="inline-flex items-center gap-1 text-xs font-medium text-nx-accent hover:underline"
          >
            <span>{t("security.events.viewAllAudit") || "View in Audit Log"}</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </Link>
        </div>
      </CardHeader>

      <CardContent className="flex-1 pb-4">
        <SectionState
          isLoading={isLoading}
          onRetry={onRetry}
          isEmpty={events.length === 0}
          emptyMessage={
            t("security.events.noEvents") || "No security events recorded in this period."
          }
          skeletonType="rows"
          skeletonRows={5}
          height={240}
        >
          <div className="max-h-[340px] overflow-x-auto overflow-y-auto pe-1">
            <Table>
              <TableHeader sticky>
                <TableRow className="border-b border-nx-line hover:bg-transparent">
                  <TableHead>{t("security.events.time") || "Timestamp"}</TableHead>
                  <TableHead>{t("security.events.eventType") || "Event Type"}</TableHead>
                  <TableHead>{t("security.events.actor") || "Actor / User"}</TableHead>
                  <TableHead>{t("security.events.sourceIp") || "IP Address"}</TableHead>
                  <TableHead className="text-center">{t("common.status") || "Status"}</TableHead>
                  <TableHead className="text-end">{t("common.details") || "Details"}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {events.map((event, idx) => {
                  const badgeVariant =
                    EVENT_TYPE_BADGE_VARIANTS[event.eventType] ??
                    (event.isSuccess ? "outline" : "destructive");
                  const eventKey =
                    event.id && event.id.trim() !== ""
                      ? event.id
                      : `event-${event.eventType}-${event.timestamp}-${idx}`;

                  return (
                    <TableRow
                      key={eventKey}
                      clickable
                      onClick={() => onSelectEvent(event)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          onSelectEvent(event);
                        }
                      }}
                    >
                      <TableCell className="py-2.5">
                        <CellDate
                          value={event.timestamp}
                          format="datetime"
                          muted
                          className="text-xs"
                        />
                      </TableCell>

                      <TableCell className="py-2.5">
                        <Badge
                          variant={badgeVariant}
                          className="border-nx-line px-2 py-0.5 text-xs"
                        >
                          {event.eventType}
                        </Badge>
                      </TableCell>

                      <TableCell className="py-2.5 text-xs font-medium text-nx-ink">
                        {event.username || "System / Anonymous"}
                      </TableCell>

                      <TableCell className="py-2.5 text-xs tabular-nums text-nx-ink-2" dir="ltr">
                        {event.ipAddress || "-"}
                      </TableCell>

                      <TableCell className="py-2.5 text-center">
                        <div className="flex justify-center">
                          <CellStatusDot
                            tone={event.isSuccess ? "success" : "danger"}
                            label={event.isSuccess ? "Success" : "Blocked"}
                          />
                        </div>
                      </TableCell>

                      <TableCell className="py-2.5 text-end">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectEvent(event);
                          }}
                          className="h-7 w-7 p-0 text-nx-ink-3 hover:text-nx-ink"
                          title="View event details"
                          aria-label={t("common.details") || "Details"}
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </SectionState>
      </CardContent>
    </Card>
  );
});
