// FILE-EXCEPTION: rule bypass for existing large file
"use client";

import React, { useEffect, useState, type CSSProperties } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Calendar } from "lucide-react";
import { cn } from "@core/common/utils";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@core/ui/card";
import { Button } from "@core/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@core/ui/tooltip";
import type {
  CalendarResource,
  OperationsCalendarBlock,
  OperationsCalendarDay,
} from "@modules/venue/operations-calendar/src/domain/entities/OperationsCalendar";
import {
  blockPosition,
  buildTimeSlots,
  localPrefillForInstant,
  placeBlocksOnTracks,
} from "@modules/venue/operations-calendar/src/presentation/viewmodels/useCalendarLayout";
import { resolveSportIcon } from "@modules/venue/shared/src/presentation/utils/sportIcons";
import { VenueCourtMotif } from "@modules/venue/shared";

const SLOT_WIDTH = 72;
const BLOCK_HEIGHT = 42;

interface Props {
  day: OperationsCalendarDay | null;
  resources: CalendarResource[];
  locale: string;
  direction: "ltr" | "rtl";
  canCreateBooking?: boolean;
  t: (key: string, values?: Record<string, string | number>) => string;
}

function statusBlockClasses(status: OperationsCalendarBlock["status"]) {
  switch (status) {
    case "CheckedIn":
      return "border-success/60 bg-success/15 text-success hover:bg-success/25 focus-visible:ring-success shadow-nx-xs";
    case "Held":
      return "border-warning/60 bg-warning/15 text-warning border-dashed hover:bg-warning/25 focus-visible:ring-warning";
    case "Completed":
      return "border-nx-line bg-nx-surface-subtle text-nx-ink-2 hover:bg-nx-hover";
    case "Confirmed":
    default:
      return "border-primary/50 bg-nx-accent-wash text-nx-accent hover:bg-nx-accent-wash focus-visible:ring-nx-accent";
  }
}

function formatLocalTime(value: string, locale: string, timeZoneId: string) {
  try {
    return new Intl.DateTimeFormat(locale, {
      timeZone: timeZoneId,
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(new Date(value));
  } catch {
    return value.slice(11, 16);
  }
}

/**
 * Documentation for VenueOverviewHeroTimeline
 */
export function VenueOverviewHeroTimeline({
  day,
  resources,
  locale,
  direction,
  canCreateBooking = true,
  t,
}: Props) {
  const router = useRouter();
  const [now, setNow] = useState(() => (day ? Date.parse(day.asOfUtc) : Date.now()));

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  if (!day || resources.length === 0) {
    return (
      <Card
        className="relative overflow-hidden border-nx-line bg-nx-surface"
        data-testid="hero-timeline"
      >
        <VenueCourtMotif variant="padel" />
        <CardHeader className="border-b border-nx-line pb-3">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <CardTitle className="text-sm font-bold text-nx-ink">
                {t("venueOverview.heroTimeline.title", {
                  defaultValue: "Today’s Venue Activity",
                })}
              </CardTitle>
              <CardDescription className="text-xs text-nx-ink-2">
                {t("venueOverview.heroTimeline.subtitle", {
                  defaultValue: "Resource × Time operational timeline across courts and fields.",
                })}
              </CardDescription>
            </div>
            <Link
              href="/venue/calendar"
              className="flex shrink-0 items-center gap-1 text-xs font-semibold text-nx-accent hover:underline"
            >
              <span>
                {t("venueOverview.quickActions.openCalendar", { defaultValue: "Open Calendar" })}
              </span>
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        </CardHeader>
        <CardContent className="p-8">
          <div className="bg-nx-surface-subtle flex flex-col items-center justify-center rounded-nx-md border border-dashed border-nx-line p-8 text-center text-xs text-nx-ink-3">
            <Calendar className="mb-2 size-8 text-nx-ink-3" aria-hidden="true" />
            <p className="font-medium text-nx-ink">
              {t("venueOverview.resourceActivity.noResources", {
                defaultValue: "No schedulable resources configured.",
              })}
            </p>
            <p className="mt-1 text-nx-ink-3">
              {t("venueOverview.empty.noFacilityDescription", {
                defaultValue: "Create a facility and resources to view activity.",
              })}
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const slots = buildTimeSlots(day, locale);
  const timelineWidth = Math.max(SLOT_WIDTH, slots.length * SLOT_WIDTH);
  const from = Date.parse(day.fromUtc);
  const to = Date.parse(day.toUtc);
  const currentPercent =
    now >= from && now < to && to > from ? ((now - from) / (to - from)) * 100 : null;

  const handleOpenBooking = (block: OperationsCalendarBlock) => {
    router.push(`/venue/bookings/${encodeURIComponent(block.reservationId)}`);
  };

  const handleEmptySlot = (resource: CalendarResource, instantUtc: string) => {
    if (!canCreateBooking) return;
    const prefill = localPrefillForInstant(instantUtc, day.timeZoneId);
    const params = new URLSearchParams({
      facilityId: resource.facilityId,
      resourceId: resource.id,
      date: prefill.date,
      startTime: prefill.startTime,
      durationMinutes: String(resource.slotPolicy?.slotDurationMinutes ?? 60),
    });
    router.push(`/venue/bookings/new?${params.toString()}`);
  };

  return (
    <Card
      className="relative overflow-hidden border-nx-line bg-nx-surface"
      data-testid="hero-timeline"
    >
      {/* Delicate Court Geometry Watermark */}
      <VenueCourtMotif variant="padel" />

      <CardHeader className="bg-nx-surface relative z-10 border-b border-nx-line pb-3 backdrop-blur-sm">
        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
          <div>
            <div className="flex items-center gap-2">
              <span
                className="flex size-2 animate-pulse rounded-full bg-success"
                aria-hidden="true"
              />
              <CardTitle className="text-sm font-bold text-nx-ink">
                {t("venueOverview.heroTimeline.title", {
                  defaultValue: "Today’s Venue Activity",
                })}
              </CardTitle>
            </div>
            <CardDescription className="mt-0.5 text-xs text-nx-ink-2">
              {t("venueOverview.heroTimeline.subtitle", {
                defaultValue: "Resource × Time operational timeline across courts and fields.",
              })}
            </CardDescription>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            {/* Status Legend Pills */}
            <div className="flex items-center gap-2 font-medium">
              <span className="inline-flex items-center gap-1 text-[11px] text-nx-ink-2">
                <span className="size-2 rounded-full bg-success" />
                {t("operationsCalendar.status.CheckedIn", { defaultValue: "Checked In" })}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] text-nx-ink-2">
                <span className="size-2 rounded-full bg-nx-accent" />
                {t("operationsCalendar.status.Confirmed", { defaultValue: "Confirmed" })}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] text-nx-ink-2">
                <span className="size-2 rounded-full bg-warning" />
                {t("operationsCalendar.status.Held", { defaultValue: "Held" })}
              </span>
            </div>

            <Link
              href="/venue/calendar"
              className="flex items-center gap-1 border-s border-nx-line ps-2 text-xs font-semibold text-nx-accent hover:underline"
            >
              <span>
                {t("venueOverview.quickActions.openCalendar", { defaultValue: "Open Calendar" })}
              </span>
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        <TooltipProvider delayDuration={150}>
          <div className="relative overflow-x-auto" data-testid="hero-timeline-scroll">
            <div className="min-w-max" dir="ltr">
              {/* Time Slot Header Row */}
              <div className="bg-nx-surface-subtle sticky top-0 z-20 flex border-b border-nx-line">
                <div
                  className="bg-nx-surface-subtle sticky left-0 z-30 flex w-48 shrink-0 items-center border-r border-nx-line px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-nx-ink"
                  dir={direction}
                >
                  {t("operationsCalendar.timeline.resource", { defaultValue: "Resource" })}
                </div>
                <div className="flex" style={{ width: timelineWidth }}>
                  {slots.map((slot) => (
                    <div
                      key={slot.instantUtc}
                      className="border-nx-line w-[72px] shrink-0 border-r px-2 py-2 text-center font-mono text-[11px] tabular-nums text-nx-ink-2"
                    >
                      {slot.label}
                    </div>
                  ))}
                </div>
              </div>

              {/* Resource Lane Rows */}
              {resources.map((resource) => {
                const resBlocks = day.blocks.filter((b) => b.resourceId === resource.id);
                const placed = placeBlocksOnTracks(resBlocks);
                const trackCount = Math.max(1, ...placed.map((item) => item.track + 1));
                const laneHeight = Math.max(54, trackCount * BLOCK_HEIGHT + 12);
                const SportIcon = resolveSportIcon(resource.name);

                return (
                  <div
                    key={resource.id}
                    className="hover:bg-nx-surface-subtle group flex border-b border-nx-line transition-colors"
                    style={{ minHeight: laneHeight }}
                    data-resource-id={resource.id}
                  >
                    {/* Sticky Resource Lane Title */}
                    <div
                      className="sticky left-0 z-20 flex w-48 shrink-0 items-center gap-2.5 border-r border-nx-line bg-nx-surface px-3.5 py-2.5 shadow-[1px_0_0_0_var(--nx-line)]"
                      dir={direction}
                    >
                      <div className="rounded-nx-xs bg-nx-surface-subtle flex size-7 shrink-0 items-center justify-center border border-nx-line text-nx-accent">
                        {SportIcon}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold text-nx-ink transition-colors group-hover:text-nx-accent">
                          {resource.name}
                        </p>
                        <p className="truncate text-[10px] text-nx-ink-3">{resource.profileName}</p>
                      </div>
                    </div>

                    {/* Lane Timeline Track */}
                    <div
                      className="relative flex"
                      style={{ width: timelineWidth, height: laneHeight }}
                    >
                      {/* Background Hourly Grid Slots */}
                      {slots.map((slot) => {
                        const slotStart = Date.parse(slot.instantUtc);
                        const slotEnd = slotStart + 60 * 60 * 1000;
                        const occupied = placed.some(
                          ({ block }) =>
                            Date.parse(block.startUtc) < slotEnd &&
                            slotStart < Date.parse(block.endUtc),
                        );

                        return (
                          <Button
                            variant="ghost"
                            type="button"
                            key={slot.instantUtc}
                            className={cn(
                              "border-nx-line h-full w-[72px] shrink-0 rounded-none border-r p-0 text-transparent outline-none transition-colors",
                              occupied
                                ? "cursor-default hover:bg-transparent"
                                : canCreateBooking
                                  ? "hover:bg-nx-accent-wash focus-visible:bg-nx-accent-wash cursor-pointer focus-visible:z-10"
                                  : "cursor-default hover:bg-transparent",
                            )}
                            aria-label={
                              occupied
                                ? undefined
                                : t("operationsCalendar.timeline.emptySlot", {
                                    resource: resource.name,
                                    time: slot.label,
                                    defaultValue: `Free slot on ${resource.name} at ${slot.label}`,
                                  })
                            }
                            tabIndex={occupied || !canCreateBooking ? -1 : 0}
                            onClick={() => handleEmptySlot(resource, slot.instantUtc)}
                            title={
                              occupied
                                ? undefined
                                : canCreateBooking
                                  ? `+ Book ${resource.name} at ${slot.label}`
                                  : undefined
                            }
                          >
                            {slot.label}
                          </Button>
                        );
                      })}

                      {/* Booking Blocks */}
                      {placed.map(({ block, track }) => {
                        const position = blockPosition(block, day);
                        const start = formatLocalTime(block.startUtc, locale, day.timeZoneId);
                        const end = formatLocalTime(block.endUtc, locale, day.timeZoneId);
                        const statusLabel = t(`operationsCalendar.status.${block.status}`, {
                          defaultValue: block.status,
                        });
                        const pixelWidth = (position.widthPercent / 100) * timelineWidth;
                        const isCompact = pixelWidth < 60;
                        const compactRef = `#${block.reservationNumber.replace(/^RES-?/i, "") || block.reservationNumber}`;
                        const accessibleLabel = t("operationsCalendar.timeline.bookingLabel", {
                          reference: block.reservationNumber,
                          status: statusLabel,
                          start,
                          end,
                          resource: resource.name,
                          defaultValue: `${block.reservationNumber}: ${statusLabel}, ${start}–${end} on ${resource.name}`,
                        });

                        const blockButton = (
                          <Button
                            variant="ghost"
                            type="button"
                            className={cn(
                              "rounded-nx-xs absolute z-10 cursor-pointer select-none overflow-hidden border p-1 text-left text-[11px] leading-tight outline-none transition-all duration-nx-micro focus-visible:z-30 focus-visible:ring-2",
                              statusBlockClasses(block.status),
                            )}
                            style={
                              {
                                left: `${position.leftPercent}%`,
                                width: `${position.widthPercent}%`,
                                minWidth: isCompact ? 36 : 44,
                                top: 6 + track * BLOCK_HEIGHT,
                                height: BLOCK_HEIGHT - 6,
                              } as CSSProperties
                            }
                            onClick={() => handleOpenBooking(block)}
                            title={
                              isCompact
                                ? undefined
                                : `${block.reservationNumber} · ${statusLabel} (${start}–${end})`
                            }
                            aria-label={accessibleLabel}
                          >
                            {isCompact ? (
                              <div className="flex h-full w-full items-center justify-center font-mono text-[10px] font-bold">
                                {block.status === "CheckedIn" && (
                                  <span className="me-1 size-1.5 shrink-0 animate-pulse rounded-full bg-success" />
                                )}
                                <span className="truncate">{compactRef}</span>
                              </div>
                            ) : (
                              <div className="flex h-full w-full flex-col justify-center">
                                <div className="flex items-center gap-1 truncate font-bold">
                                  {block.status === "CheckedIn" && (
                                    <span className="size-1.5 shrink-0 animate-pulse rounded-full bg-success" />
                                  )}
                                  <span className="truncate">{block.reservationNumber}</span>
                                </div>
                                <div className="truncate text-[10px] opacity-90">
                                  {statusLabel} · {start}–{end}
                                </div>
                              </div>
                            )}
                          </Button>
                        );

                        if (isCompact) {
                          return (
                            <Tooltip key={block.reservationId}>
                              <TooltipTrigger asChild>{blockButton}</TooltipTrigger>
                              <TooltipContent side="top" className="text-xs">
                                <div className="font-semibold">{block.reservationNumber}</div>
                                <div className="text-[10px] text-nx-ink-2">
                                  {statusLabel} · {start}–{end}
                                </div>
                              </TooltipContent>
                            </Tooltip>
                          );
                        }

                        return (
                          <React.Fragment key={block.reservationId}>{blockButton}</React.Fragment>
                        );
                      })}

                      {/* Current Time Needle */}
                      {currentPercent != null && (
                        <div
                          className="pointer-events-none absolute inset-y-0 z-20 w-0.5 bg-destructive"
                          style={{ left: `${currentPercent}%` }}
                          title={t("operationsCalendar.timeline.currentTime", {
                            defaultValue: "Current Time",
                          })}
                        >
                          <div className="size-2 -translate-x-[3px] rounded-full bg-destructive" />
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </TooltipProvider>
      </CardContent>
    </Card>
  );
}
