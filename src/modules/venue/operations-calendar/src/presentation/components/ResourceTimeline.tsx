"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { Ban } from "lucide-react";
import { cn } from "@core/common/utils";
import { Button } from "@core/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@core/ui/tooltip";
import {
  isClosureBlock,
  type CalendarResource,
  type OperationsCalendarBlock,
  type OperationsCalendarDay,
} from "../../domain/entities/OperationsCalendar";
import {
  blockPosition,
  buildTimeSlots,
  placeBlocksOnTracks,
} from "../viewmodels/useCalendarLayout";

const SLOT_WIDTH = 80;
const BLOCK_HEIGHT = 40;

interface ResourceTimelineProps {
  day: OperationsCalendarDay;
  resources: CalendarResource[];
  locale: string;
  direction: "ltr" | "rtl";
  canCreate: boolean;
  t: (key: string, values?: Record<string, string | number>) => string;
  onOpen: (block: OperationsCalendarBlock) => void;
  onEmptySlot: (resource: CalendarResource, instantUtc: string) => void;
}

function statusClass(block: OperationsCalendarBlock) {
  if (isClosureBlock(block)) {
    return "border-warning/40 bg-warning/20 font-semibold text-warning";
  }
  if (block.status === "Held") return "border-warning/50 bg-warning/15 text-warning";
  if (block.status === "CheckedIn") return "border-info/50 bg-info/15 text-info";
  if (block.status === "Completed") return "border-nx-line bg-nx-raised text-nx-ink-2";
  if (block.status === "NoShow") {
    return "border-destructive/60 bg-destructive/15 font-semibold text-destructive";
  }
  if (block.status === "Cancelled") {
    return "border-nx-line-hi bg-nx-raised text-nx-ink-2 line-through";
  }
  return "border-success/50 bg-success/15 text-success";
}

function localTime(value: string, locale: string, timeZoneId: string) {
  return new Intl.DateTimeFormat(locale, {
    timeZone: timeZoneId,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(value));
}

/**
 * Multi-lane timeline rendering booking blocks, closures, and bookable sub-slots per resource.
 */
export function ResourceTimeline(props: ResourceTimelineProps) {
  const slots = buildTimeSlots(props.day, props.locale);
  const timelineWidth = Math.max(SLOT_WIDTH, slots.length * SLOT_WIDTH);
  const [now, setNow] = useState(() => Date.parse(props.day.asOfUtc));

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const from = Date.parse(props.day.fromUtc);
  const to = Date.parse(props.day.toUtc);
  const currentPercent = now >= from && now < to ? ((now - from) / (to - from)) * 100 : null;

  return (
    <TooltipProvider delayDuration={150}>
      <div
        className="overflow-auto rounded-nx-lg border border-nx-line bg-nx-surface"
        data-testid="resource-timeline"
        dir="ltr"
      >
        <div className="min-w-max" dir="ltr">
          <div className="flex border-b border-nx-line bg-nx-raised">
            {/* Keep positioning box aligned with parent dir="ltr" time axis so sticky start-0 / border-e stay anchored left. */}
            <div className="sticky start-0 z-30 flex w-32 shrink-0 items-center border-e border-nx-line bg-nx-raised px-2.5 text-sm font-semibold sm:w-44 sm:px-4 md:w-56">
              <span dir={props.direction} className="w-full text-start">
                {props.t("operationsCalendar.timeline.courtOrSpace")}
              </span>
            </div>
            <div className="flex" style={{ width: timelineWidth }}>
              {slots.map((slot) => (
                <div
                  key={slot.instantUtc}
                  data-dst-duplicate={slot.isDstDuplicate ? "true" : undefined}
                  title={
                    slot.isDstDuplicate
                      ? props.t("operationsCalendar.timeline.dstDuplicateHint", {
                          defaultValue: "Second occurrence of repeated daylight saving hour",
                        })
                      : undefined
                  }
                  className="w-20 shrink-0 border-e border-nx-line px-2 py-3 text-xs tabular-nums text-nx-ink-2"
                >
                  <bdi dir="ltr">{slot.label}</bdi>
                  {slot.isDstDuplicate && (
                    <bdi
                      dir={props.direction}
                      className="block whitespace-nowrap text-[11px] font-medium leading-tight text-nx-ink-3"
                    >
                      (
                      {props.t("operationsCalendar.timeline.dstSecondOccurrence", {
                        defaultValue: "2nd",
                      })}
                      )
                    </bdi>
                  )}
                </div>
              ))}
            </div>
          </div>

          {props.resources.map((resource) => {
            const placed = placeBlocksOnTracks(
              props.day.blocks.filter((block) => block.resourceId === resource.id),
            );
            const trackCount = Math.max(1, ...placed.map((item) => item.track + 1));
            const laneHeight = Math.max(64, trackCount * BLOCK_HEIGHT + 16);

            return (
              <div
                key={resource.id}
                className="flex border-b border-nx-line last:border-b-0"
                style={{ minHeight: laneHeight }}
                data-resource-id={resource.id}
              >
                <div className="sticky start-0 z-30 w-32 shrink-0 border-e border-nx-line bg-nx-surface px-2.5 py-3 sm:w-44 sm:px-4 md:w-56">
                  <div dir={props.direction}>
                    <p dir="auto" className="line-clamp-2 text-sm font-semibold text-nx-ink">
                      {resource.name}
                    </p>
                    <p dir="auto" className="line-clamp-2 text-xs text-nx-ink-3">
                      {resource.profileName}
                    </p>
                  </div>
                </div>

                <div className="relative flex" style={{ width: timelineWidth, height: laneHeight }}>
                  {slots.map((slot) => {
                    const slotStart = Date.parse(slot.instantUtc);
                    const subSlots = [
                      {
                        start: slotStart,
                        end: slotStart + 30 * 60 * 1000,
                        instantUtc: slot.instantUtc,
                        label: slot.label,
                      },
                      {
                        start: slotStart + 30 * 60 * 1000,
                        end: slotStart + 60 * 60 * 1000,
                        instantUtc: new Date(slotStart + 30 * 60 * 1000).toISOString(),
                        label: localTime(
                          new Date(slotStart + 30 * 60 * 1000).toISOString(),
                          props.locale,
                          props.day.timeZoneId,
                        ),
                      },
                    ];

                    return (
                      <div
                        key={slot.instantUtc}
                        className="flex h-full w-20 shrink-0 border-e border-nx-line"
                      >
                        {subSlots.map((sub) => {
                          const occupied = placed.some(
                            ({ block }) =>
                              Date.parse(block.startUtc) < sub.end &&
                              sub.start < Date.parse(block.endUtc),
                          );
                          const slotTimeLabel = slot.isDstDuplicate
                            ? `\u2066\u200E${sub.label}\u2069 (\u2068${props.t("operationsCalendar.timeline.dstSecondOccurrence", { defaultValue: "2nd" })}\u2069)`
                            : sub.label;
                          return (
                            <Button
                              variant="ghost"
                              type="button"
                              key={sub.instantUtc}
                              className="h-full w-10 shrink-0 rounded-none border-e border-dashed border-nx-line p-0 outline-none last:border-e-0 hover:bg-nx-hover focus-visible:z-20 focus-visible:shadow-nx-focus"
                              aria-label={
                                occupied
                                  ? undefined
                                  : props.t("operationsCalendar.timeline.emptySlot", {
                                      resource: resource.name,
                                      time: slotTimeLabel,
                                    })
                              }
                              aria-hidden={occupied || undefined}
                              tabIndex={occupied ? -1 : undefined}
                              disabled={!props.canCreate || occupied}
                              onClick={() => props.onEmptySlot(resource, sub.instantUtc)}
                            />
                          );
                        })}
                      </div>
                    );
                  })}

                  {placed.map(({ block, track }) => {
                    const position = blockPosition(block, props.day);
                    const start = localTime(block.startUtc, props.locale, props.day.timeZoneId);
                    const end = localTime(block.endUtc, props.locale, props.day.timeZoneId);
                    const closure = isClosureBlock(block);
                    const status = props.t(`operationsCalendar.status.${block.status}`);
                    const pixelWidth = (position.widthPercent / 100) * timelineWidth;
                    const isCompact = pixelWidth < 60;
                    const compactRef = closure
                      ? null
                      : `#${block.reservationNumber.replace(/^RES-?/i, "") || block.reservationNumber}`;

                    const blockButton = (
                      <Button
                        variant="ghost"
                        type="button"
                        className={cn(
                          "absolute z-10 overflow-hidden rounded-nx-sm border p-1 text-start text-[11px] leading-tight outline-none focus-visible:z-20 focus-visible:shadow-nx-focus",
                          statusClass(block),
                        )}
                        style={
                          {
                            left: `${position.leftPercent}%`,
                            width: `${position.widthPercent}%`,
                            minWidth: isCompact ? 30 : 34,
                            top: 7 + track * BLOCK_HEIGHT,
                            height: BLOCK_HEIGHT - 4,
                          } as CSSProperties
                        }
                        aria-label={props.t("operationsCalendar.timeline.bookingLabel", {
                          reference: block.reservationNumber,
                          status,
                          start,
                          end,
                          resource: resource.name,
                        })}
                        onClick={() => {
                          props.onOpen(block);
                        }}
                      >
                        {isCompact ? (
                          <div className="flex h-full w-full items-center justify-center font-mono text-[11px] font-bold">
                            {closure ? (
                              <Ban className="size-3 shrink-0" aria-hidden="true" />
                            ) : (
                              <span className="truncate">{compactRef}</span>
                            )}
                          </div>
                        ) : (
                          <div className="flex h-full w-full flex-col justify-center">
                            <span className="flex items-center gap-1 truncate font-semibold">
                              {closure ? (
                                <>
                                  <Ban className="size-3 shrink-0" aria-hidden="true" />
                                  <span className="truncate">{status}</span>
                                </>
                              ) : (
                                block.reservationNumber
                              )}
                            </span>
                            <span className="block truncate text-[11px]">
                              {status} · {start}–{end}
                            </span>
                          </div>
                        )}
                      </Button>
                    );

                    if (isCompact) {
                      return (
                        <Tooltip key={block.reservationId}>
                          <TooltipTrigger asChild>{blockButton}</TooltipTrigger>
                          <TooltipContent side="top" className="text-xs">
                            <div className="flex items-center gap-1 font-semibold">
                              {closure ? (
                                <>
                                  <Ban className="size-3 shrink-0" aria-hidden="true" />
                                  <span>{status}</span>
                                </>
                              ) : (
                                block.reservationNumber
                              )}
                            </div>
                            <div className="text-[11px] text-nx-ink-2">
                              {status} · {start}–{end}
                            </div>
                          </TooltipContent>
                        </Tooltip>
                      );
                    }

                    return <div key={block.reservationId}>{blockButton}</div>;
                  })}

                  {currentPercent != null && (
                    <div
                      className="pointer-events-none absolute inset-y-0 z-20 w-px bg-destructive"
                      style={{ left: `${currentPercent}%` }}
                      title={props.t("operationsCalendar.timeline.currentTime")}
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </TooltipProvider>
  );
}
