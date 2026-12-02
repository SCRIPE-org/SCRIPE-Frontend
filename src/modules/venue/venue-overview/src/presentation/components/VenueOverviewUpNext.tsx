"use client";

import Link from "next/link";
import { ArrowUpRight, Clock, ExternalLink } from "lucide-react";
import { CellAvatar, CellStatusDot, type CellStatusDotTone } from "@core/crud/cells";
import { Button } from "@core/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@core/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@core/ui/table";
import type { Booking360Status } from "@modules/venue";
import type { VenueOverviewUpNextItem } from "../../domain/entities/VenueOverview";
import { resolveSportIcon } from "@modules/venue";

interface Props {
  items: VenueOverviewUpNextItem[];
  t: (key: string, values?: Record<string, string | number>) => string;
}

/** Human-readable labels for booking statuses — avoids cross-module i18n dependency */
const STATUS_LABELS: Record<Booking360Status, string> = {
  Confirmed: "Confirmed",
  CheckedIn: "Checked In",
  Held: "Held",
  Completed: "Completed",
  Cancelled: "Cancelled",
  NoShow: "No Show",
  Draft: "Draft",
  Requested: "Requested",
  PendingApproval: "Pending Approval",
  PartiallyFulfilled: "Partially Fulfilled",
  Rejected: "Rejected",
  Expired: "Expired",
};

function getStatusTone(status: Booking360Status): CellStatusDotTone {
  switch (status) {
    case "Held":
      return "warning";
    case "Confirmed":
      return "accent";
    case "CheckedIn":
      return "success";
    default:
      return "neutral";
  }
}

/**
 * Documentation for module export
 */
export function VenueOverviewUpNext({ items, t }: Props) {
  return (
    <Card
      className="overflow-hidden border-nx-line bg-nx-surface"
      data-testid="venue-overview-up-next"
    >
      <CardHeader className="border-b border-nx-line pb-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-sm font-bold text-nx-ink">
              {t("venueOverview.upNext.title", { defaultValue: "Up Next" })}
            </CardTitle>
            <CardDescription className="text-xs text-nx-ink-2">
              {t("venueOverview.upNext.subtitle", {
                defaultValue: "Who is arriving next? Next reservations scheduled for today.",
              })}
            </CardDescription>
          </div>
          <Link
            href="/venue/calendar"
            className="flex shrink-0 items-center gap-1 text-xs font-semibold text-nx-accent hover:underline"
          >
            <span>
              {t("venueOverview.quickActions.openCalendar", { defaultValue: "View Calendar" })}
            </span>
            <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {items.length === 0 ? (
          <div className="flex h-44 items-center justify-center p-6 text-center text-xs text-nx-ink-3">
            {t("venueOverview.upNext.noUpcoming", {
              defaultValue: "No upcoming reservations scheduled for today.",
            })}
          </div>
        ) : (
          <Table className="text-xs">
            <TableHeader sticky>
              <TableRow className="bg-nx-raised hover:bg-nx-raised">
                <TableHead className="text-xs font-semibold text-nx-ink-2">
                  {t("venueOverview.upNext.columns.time", { defaultValue: "Time" })}
                </TableHead>
                <TableHead className="text-xs font-semibold text-nx-ink-2">
                  {t("venueOverview.upNext.columns.customer", { defaultValue: "Customer" })}
                </TableHead>
                <TableHead className="text-xs font-semibold text-nx-ink-2">
                  {t("venueOverview.upNext.columns.resource", { defaultValue: "Resource" })}
                </TableHead>
                <TableHead className="text-xs font-semibold text-nx-ink-2">
                  {t("venueOverview.upNext.columns.status", { defaultValue: "Status" })}
                </TableHead>
                <TableHead className="text-end text-xs font-semibold text-nx-ink-2">
                  {t("venueOverview.upNext.columns.action", { defaultValue: "Action" })}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item) => {
                const timePart =
                  item.startLocal.split("T")[1]?.slice(0, 5) ?? item.startLocal.slice(11, 16);
                const endTimePart =
                  item.endLocal.split("T")[1]?.slice(0, 5) ?? item.endLocal.slice(11, 16);
                const SportIcon = resolveSportIcon(item.resourceName);
                const customerLabel =
                  item.customerDisplayName ||
                  (item.customerPartyId
                    ? t("venueOverview.upNext.customerUnavailable", {
                        defaultValue: "Customer unavailable",
                      })
                    : t("venueOverview.upNext.customerRestricted", {
                        defaultValue: "Restricted",
                      }));

                return (
                  <TableRow
                    key={item.reservationId}
                    className="group transition-colors hover:bg-nx-hover"
                  >
                    {/* Time */}
                    <TableCell className="whitespace-nowrap">
                      <div
                        className="flex items-center gap-1.5 font-mono font-bold tabular-nums text-nx-ink"
                        dir="ltr"
                      >
                        <Clock className="size-3.5 text-nx-ink-3" aria-hidden="true" />
                        <span>
                          {timePart} – {endTimePart}
                        </span>
                      </div>
                    </TableCell>

                    {/* Customer */}
                    <TableCell className="whitespace-nowrap">
                      <CellAvatar
                        name={customerLabel}
                        size="sm"
                        className="max-w-[180px]"
                      />
                    </TableCell>

                    {/* Resource */}
                    <TableCell className="whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <span className="text-nx-accent">{SportIcon}</span>
                        <span className="max-w-[140px] truncate font-semibold text-nx-ink">
                          {item.resourceName}
                        </span>
                      </div>
                    </TableCell>

                    {/* Status & Reference */}
                    <TableCell className="whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <CellStatusDot
                          label={STATUS_LABELS[item.status] || item.status}
                          tone={getStatusTone(item.status)}
                        />
                        <span
                          className="hidden font-mono text-[11px] text-nx-ink-3 sm:inline"
                          dir="ltr"
                        >
                          {item.reservationNumber}
                        </span>
                      </div>
                    </TableCell>

                    {/* Action */}
                    <TableCell className="whitespace-nowrap text-end">
                      <Button
                        asChild
                        variant="outline"
                        size="sm"
                        className="h-7 gap-1 border-nx-line px-2.5 text-xs hover:border-nx-accent hover:text-nx-accent"
                      >
                        <Link href={`/venue/bookings/${encodeURIComponent(item.reservationId)}`}>
                          <span>{item.status === "Held" ? "Review" : "Open"}</span>
                          <ExternalLink className="size-3" aria-hidden="true" />
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
