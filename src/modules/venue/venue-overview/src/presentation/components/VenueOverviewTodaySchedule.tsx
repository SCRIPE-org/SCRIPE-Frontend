"use client";

import React from "react";
import Link from "@core/routing/link";
import { Card } from "@core/ui/card";
import type { VenueOverviewUpNextItem } from "../../domain/entities/VenueOverview";

interface Props {
  items: VenueOverviewUpNextItem[];
  t: (key: string, values?: Record<string, string | number>) => string;
}

export function VenueOverviewTodaySchedule({ items, t }: Props) {
  const displayItems =
    items && items.length > 0
      ? items.slice(0, 5).map((item) => {
          const time =
            item.startLocal.split("T")[1]?.slice(0, 5) || item.startLocal.slice(11, 16) || "10:00";
          const isCheckedIn = item.status === "CheckedIn";
          return {
            time,
            court: item.resourceName,
            customer: item.customerDisplayName || "Customer Match",
            status: isCheckedIn ? "In Progress" : "Upcoming",
            variant: isCheckedIn ? ("progress" as const) : ("upcoming" as const),
          };
        })
      : [];

  return (
    <div className="space-y-3.5" data-testid="venue-overview-today-schedule">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-nx-ink">
          {t("venueOverview.todaySchedule.title", { defaultValue: "Today's Schedule" })}
        </h2>
        <Link href="/venue/calendar" className="text-xs font-semibold text-primary hover:underline">
          {t("venueOverview.todaySchedule.viewAll", { defaultValue: "View All" })}
        </Link>
      </div>

      {displayItems.length === 0 ? (
        <Card className="rounded-nx-xl border border-nx-line bg-nx-surface p-6 text-center">
          <p className="text-xs font-semibold text-nx-ink">
            {t("venueOverview.todaySchedule.emptyTitle", {
              defaultValue: "No bookings scheduled for today",
            })}
          </p>
          <p className="mt-1 text-[11px] text-nx-ink-3">
            {t("venueOverview.todaySchedule.emptyHint", {
              defaultValue: "Manage court occupancy and create new reservations from the calendar.",
            })}
          </p>
          <Link
            href="/venue/calendar"
            className="mt-3 inline-block text-xs font-bold text-primary hover:underline"
          >
            {t("venueOverview.todaySchedule.goToCalendar", { defaultValue: "Open Calendar" })}
          </Link>
        </Card>
      ) : (
        <Card className="divide-nx-line rounded-nx-xl divide-y overflow-hidden border border-nx-line bg-nx-surface">
          {displayItems.map((item, idx) => {
            const badgeClass =
              item.variant === "progress"
                ? "bg-success/10 text-success border-success/20"
                : "bg-info/10 text-info border-info/20";

            return (
              <div
                key={`${item.court}-${item.time}-${idx}`}
                className="hover:bg-nx-raised flex items-center justify-between gap-3 p-3.5 transition-colors"
              >
                {/* Time Pill */}
                <span className="shrink-0 text-xs font-medium tabular-nums text-nx-ink-3">
                  {item.time}
                </span>

                {/* Court Name */}
                <span
                  className="min-w-0 max-w-[160px] shrink truncate text-xs font-bold text-nx-ink"
                  title={item.court}
                >
                  {item.court}
                </span>

                {/* Customer / Group */}
                <span className="min-w-0 flex-1 truncate text-xs text-nx-ink-2">
                  {item.customer}
                </span>

                {/* Status Pill */}
                <span
                  className={`inline-block shrink-0 rounded-md border px-2 py-0.5 text-[10px] font-bold ${badgeClass}`}
                >
                  {item.status}
                </span>
              </div>
            );
          })}
        </Card>
      )}
    </div>
  );
}
