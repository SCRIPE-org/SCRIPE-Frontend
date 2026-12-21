"use client";

import React, { memo, useState } from "react";
import { Card } from "@core/ui/card";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { EmptyState } from "@core/ui/empty-state";
import { LoadingRegion } from "@core/ui/loading-region";
import { CalendarSkeleton } from "@core/ui/skeleton-composites";
import { Popover, PopoverContent, PopoverTrigger } from "@core/ui/popover";
import { useCrudI18n } from "../hooks/useCrudI18n";
import { cn, resolveIntlLocale } from "@core/common/utils";
import { isValidTimeZoneId } from "@core/utils/timezone";
import { ChevronLeft, ChevronRight, Inbox } from "lucide-react";
import type { CrudColumn } from "../crud-columns-actions";

export type CrudCalendarLayout = "agenda-cards" | "month-grid";

export interface CrudCalendarSectionProps<TItem = any> {
  items: TItem[];
  columns: CrudColumn<TItem>[];
  calendarDateField?: string;
  calendarGroupFormatter?: (rawValue: any, item: TItem) => string;
  renderCalendarItem?: (item: TItem, actions: React.ReactNode, index: number) => React.ReactNode;
  renderRowActionButtons?: (item: TItem) => React.ReactNode;
  emptyState?: React.ReactNode;
  emptyLabel?: string;
  /** Layout preset: "agenda-cards" (default) or "month-grid" (7-col desktop + mobile agenda fallback). */
  calendarLayout?: CrudCalendarLayout;
  /** Controlled active month for "month-grid" layout. */
  calendarMonth?: Date;
  /** Callback when the user navigates months in "month-grid" layout. */
  onCalendarMonthChange?: (month: Date) => void;
  /** Authoritative IANA timezone id used to bucket UTC instants into calendar days. */
  timeZone?: string;
  /** True while initial data is loading — renders CalendarSkeleton instead of empty grid/agenda. */
  loading?: boolean;
  /** Optional handler invoked when a user activates a default calendar event chip. */
  onItemClick?: (item: TItem) => void;
}

const MAX_CELL_CHIPS = 3;

function formatDateKeyInZone(date: Date, timeZone?: string): string {
  if (!Number.isFinite(date.valueOf())) return "";
  if (timeZone && isValidTimeZoneId(timeZone)) {
    try {
      const parts = Object.fromEntries(
        new Intl.DateTimeFormat("en-CA", {
          calendar: "gregory",
          numberingSystem: "latn",
          timeZone,
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
        })
          .formatToParts(date)
          .map(({ type, value }) => [type, value]),
      );
      if (parts.year && parts.month && parts.day) {
        return `${parts.year}-${parts.month}-${parts.day}`;
      }
    } catch {
      // Fall back to UTC slice below
    }
  }
  return date.toISOString().slice(0, 10);
}

function resolveItemDateKey(rawVal: unknown, timeZone?: string): string | null {
  if (!rawVal) return null;
  if (rawVal instanceof Date) {
    return Number.isNaN(rawVal.getTime()) ? null : formatDateKeyInZone(rawVal, timeZone);
  }
  const str = String(rawVal).trim();
  if (!str) return null;
  // Pure YYYY-MM-DD calendar date strings represent a local calendar day already
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    return str;
  }
  const parsed = new Date(str);
  if (!Number.isNaN(parsed.getTime())) {
    return formatDateKeyInZone(parsed, timeZone);
  }
  const prefixMatch = str.match(/^\d{4}-\d{2}-\d{2}/);
  return prefixMatch ? prefixMatch[0] : null;
}

function localCalendarKey(year: number, monthIndex: number, day: number): string {
  const mm = String(monthIndex + 1).padStart(2, "0");
  const dd = String(day).padStart(2, "0");
  return `${year}-${mm}-${dd}`;
}

function getMonthGridDays(monthAnchor: Date) {
  const year = monthAnchor.getFullYear();
  const month = monthAnchor.getMonth();
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const startingDayOfWeek = firstDay.getDay();

  const days: Array<{
    date: Date;
    dateKey: string;
    dayNumber: number;
    isCurrentMonth: boolean;
  }> = [];

  const prevMonthLastDate = new Date(year, month, 0);
  const prevYear = prevMonthLastDate.getFullYear();
  const prevMonth = prevMonthLastDate.getMonth();
  const prevLastDay = prevMonthLastDate.getDate();

  for (let i = startingDayOfWeek - 1; i >= 0; i--) {
    const dayNum = prevLastDay - i;
    days.push({
      date: new Date(prevYear, prevMonth, dayNum),
      dateKey: localCalendarKey(prevYear, prevMonth, dayNum),
      dayNumber: dayNum,
      isCurrentMonth: false,
    });
  }

  for (let dayNum = 1; dayNum <= lastDay.getDate(); dayNum++) {
    days.push({
      date: new Date(year, month, dayNum),
      dateKey: localCalendarKey(year, month, dayNum),
      dayNumber: dayNum,
      isCurrentMonth: true,
    });
  }

  const nextMonthAnchor = new Date(year, month + 1, 1);
  const nextYear = nextMonthAnchor.getFullYear();
  const nextMonth = nextMonthAnchor.getMonth();
  const remaining = 42 - days.length;

  for (let dayNum = 1; dayNum <= remaining; dayNum++) {
    days.push({
      date: new Date(nextYear, nextMonth, dayNum),
      dateKey: localCalendarKey(nextYear, nextMonth, dayNum),
      dayNumber: dayNum,
      isCurrentMonth: false,
    });
  }

  return days;
}

function formatCalendarDayHeading(dateKey: string, intlLocale: string): string {
  const parts = dateKey.split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return dateKey;
  }
  const [year, month, day] = parts;
  return new Intl.DateTimeFormat(intlLocale, {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

function DefaultCalendarItemCard<TItem>({
  row,
  idx,
  columns,
  actionButtons,
}: {
  row: any;
  idx: number;
  columns: CrudColumn<TItem>[];
  actionButtons: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5 rounded-nx-md border border-nx-line bg-nx-raised p-2.5 text-xs">
      {columns.slice(0, 3).map((col) => {
        const rawVal = row[col.key];
        return (
          <div key={col.key} className="flex items-center justify-between gap-2">
            <span className="text-nx-ink-3">{col.label}</span>
            <span
              className={cn(
                "font-medium text-nx-ink",
                typeof rawVal === "number" && "tabular-nums",
              )}
            >
              {col.render ? col.render(rawVal, row, idx) : String(rawVal ?? "—")}
            </span>
          </div>
        );
      })}
      {actionButtons && <div className="pt-1">{actionButtons}</div>}
    </div>
  );
}

function CrudCalendarSectionInner<TItem = any>({
  items = [],
  columns = [],
  calendarDateField,
  calendarGroupFormatter,
  renderCalendarItem,
  renderRowActionButtons,
  emptyState,
  emptyLabel,
  calendarLayout = "agenda-cards",
  calendarMonth,
  onCalendarMonthChange,
  timeZone,
  loading = false,
  onItemClick,
}: CrudCalendarSectionProps<TItem>) {
  const { t, language, direction } = useCrudI18n();
  const intlLocale = resolveIntlLocale(language);
  const resolvedEmptyLabel = emptyLabel || t("crud.kanban.noItems", { defaultValue: "No items" });
  const dateKey =
    calendarDateField ||
    columns.find((c) => /date|time|at|day|due|start/i.test(c.key))?.key ||
    "createdAt";

  const [todayAnchor] = useState<Date>(() => new Date());
  const [internalMonth, setInternalMonth] = useState<Date>(() => todayAnchor);
  const activeMonth = calendarMonth ?? internalMonth;

  const setMonth = (nextMonth: Date) => {
    if (onCalendarMonthChange) {
      onCalendarMonthChange(nextMonth);
    }
    if (!calendarMonth) {
      setInternalMonth(nextMonth);
    }
  };

  // Bucket items by YYYY-MM-DD (used by month-grid) or formatted group label (used by agenda-cards)
  const groups = React.useMemo(() => {
    const map = new Map<string, TItem[]>();
    for (const item of items) {
      const rawVal = (item as any)?.[dateKey];
      const dateLabel = calendarGroupFormatter
        ? calendarGroupFormatter(rawVal, item)
        : (resolveItemDateKey(rawVal, timeZone) ??
          t("crud.calendar.unscheduled", { defaultValue: "Unscheduled" }));
      const list = map.get(dateLabel) ?? [];
      list.push(item);
      map.set(dateLabel, list);
    }
    return map;
  }, [items, dateKey, calendarGroupFormatter, timeZone, t]);

  const itemsByIsoDay = React.useMemo(() => {
    const map = new Map<string, TItem[]>();
    for (const item of items) {
      const rawVal = (item as any)?.[dateKey];
      const isoDay = resolveItemDateKey(rawVal, timeZone);
      if (!isoDay) continue;
      const list = map.get(isoDay) ?? [];
      list.push(item);
      map.set(isoDay, list);
    }
    return map;
  }, [items, dateKey, timeZone]);

  const weekdayLabels = React.useMemo(() => {
    const formatter = new Intl.DateTimeFormat(intlLocale, {
      weekday: "short",
      timeZone: "UTC",
    });
    // 2026-01-04 is a Sunday in UTC
    return Array.from({ length: 7 }, (_, idx) =>
      formatter.format(new Date(Date.UTC(2026, 0, 4 + idx))),
    );
  }, [intlLocale]);

  const monthCells = React.useMemo(() => getMonthGridDays(activeMonth), [activeMonth]);

  const todayKey = React.useMemo(() => {
    if (timeZone && isValidTimeZoneId(timeZone)) {
      return formatDateKeyInZone(todayAnchor, timeZone);
    }
    return localCalendarKey(
      todayAnchor.getFullYear(),
      todayAnchor.getMonth(),
      todayAnchor.getDate(),
    );
  }, [timeZone, todayAnchor]);

  if (loading) {
    return (
      <LoadingRegion loading={true} testId="crud-calendar-loading">
        <div dir={direction}>
          <CalendarSkeleton layout={calendarLayout} />
        </div>
      </LoadingRegion>
    );
  }

  if (calendarLayout === "month-grid") {
    const resolvedTz = timeZone && isValidTimeZoneId(timeZone) ? timeZone : undefined;
    const activeMonthPrefix = `${resolvedTz ? formatDateKeyInZone(activeMonth, resolvedTz).slice(0, 7) : localCalendarKey(activeMonth.getFullYear(), activeMonth.getMonth(), 1).slice(0, 7)}-`;
    const monthTitle = new Intl.DateTimeFormat(intlLocale, {
      month: "long",
      year: "numeric",
      ...(resolvedTz ? { timeZone: resolvedTz } : {}),
    }).format(activeMonth);
    const primaryColumn = columns[0];

    const mobileMonthDays = monthCells.filter(
      (cell) =>
        cell.isCurrentMonth &&
        cell.dateKey.startsWith(activeMonthPrefix) &&
        (itemsByIsoDay.get(cell.dateKey)?.length ?? 0) > 0,
    );

    return (
      <div dir={direction} className="space-y-3">
        {/* Month navigation toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-nx-lg border border-nx-line bg-nx-surface px-4 py-3">
          <h2 className="text-sm font-semibold text-nx-ink">{monthTitle}</h2>
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-label={t("crud.calendar.previousMonth", { defaultValue: "Previous month" })}
              onClick={() =>
                setMonth(new Date(activeMonth.getFullYear(), activeMonth.getMonth() - 1, 1))
              }
              className="h-9 w-9 p-0"
            >
              <ChevronLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setMonth(new Date())}
              className="h-9 px-3 text-xs"
            >
              {t("crud.calendar.today", { defaultValue: "Today" })}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-label={t("crud.calendar.nextMonth", { defaultValue: "Next month" })}
              onClick={() =>
                setMonth(new Date(activeMonth.getFullYear(), activeMonth.getMonth() + 1, 1))
              }
              className="h-9 w-9 p-0"
            >
              <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            </Button>
          </div>
        </div>

        {/* Desktop 7-column month grid */}
        <div className="hidden overflow-hidden rounded-nx-lg border border-nx-line bg-nx-surface md:block">
          <div className="grid grid-cols-7 border-b border-nx-line bg-nx-raised">
            {weekdayLabels.map((label, idx) => (
              <div
                key={idx}
                className="border-e border-nx-line px-2 py-2 text-center text-xs font-semibold text-nx-ink-2 last:border-e-0"
              >
                {label}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7">
            {monthCells.map((cell) => {
              const cellItems = itemsByIsoDay.get(cell.dateKey) ?? [];
              const isToday = cell.dateKey === todayKey;
              const visibleItems = cellItems.slice(0, MAX_CELL_CHIPS);
              const overflowCount = Math.max(0, cellItems.length - MAX_CELL_CHIPS);

              return (
                <div
                  key={cell.dateKey}
                  className={cn(
                    "flex min-h-[108px] flex-col justify-start gap-1.5 border-b border-e border-nx-line p-2 [&:nth-child(7n)]:border-e-0",
                    cell.isCurrentMonth ? "bg-nx-surface" : "bg-nx-raised text-nx-ink-3",
                    isToday &&
                      "border-[color:color-mix(in_srgb,var(--nx-accent)_30%,transparent)] bg-nx-accent-wash",
                  )}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={cn(
                        "inline-flex h-6 min-w-6 items-center justify-center rounded-nx-sm px-1.5 font-mono text-xs font-semibold tabular-nums",
                        isToday
                          ? "bg-nx-accent-fill text-nx-on-fill"
                          : cell.isCurrentMonth
                            ? "text-nx-ink"
                            : "text-nx-ink-3",
                      )}
                    >
                      {cell.dayNumber}
                    </span>
                    {cellItems.length > 0 && (
                      <span className="font-mono text-[11px] font-medium tabular-nums text-nx-ink-3">
                        {cellItems.length}
                      </span>
                    )}
                  </div>

                  <div className="space-y-1">
                    {visibleItems.map((row: any, idx) => {
                      const rowKey = String(row?.id ?? idx);
                      const actionButtons = renderRowActionButtons
                        ? renderRowActionButtons(row)
                        : null;
                      if (renderCalendarItem) {
                        return (
                          <div key={rowKey}>{renderCalendarItem(row, actionButtons, idx)}</div>
                        );
                      }
                      const rawPrimary = primaryColumn ? row?.[primaryColumn.key] : undefined;
                      const renderedPrimary = primaryColumn?.render
                        ? primaryColumn.render(rawPrimary, row, idx)
                        : undefined;
                      // Keep chip <button> strictly phrasing-content (no nested block <div> / <button> / <a>).
                      const chipLabel =
                        typeof renderedPrimary === "string" || typeof renderedPrimary === "number"
                          ? renderedPrimary
                          : String(
                              rawPrimary ?? row?.name ?? row?.title ?? row?.groupName ?? rowKey,
                            );
                      if (onItemClick) {
                        return (
                          <button
                            key={rowKey}
                            type="button"
                            onClick={() => onItemClick(row)}
                            className="block w-full truncate rounded-nx-sm border border-nx-line bg-nx-raised px-1.5 py-1 text-start text-[11px] font-medium text-nx-ink hover:border-nx-line-hi hover:bg-nx-hover focus-visible:outline-none focus-visible:shadow-nx-focus"
                          >
                            {chipLabel}
                          </button>
                        );
                      }
                      return (
                        <Popover key={rowKey}>
                          <PopoverTrigger asChild>
                            <button
                              type="button"
                              className="block w-full truncate rounded-nx-sm border border-nx-line bg-nx-raised px-1.5 py-1 text-start text-[11px] font-medium text-nx-ink hover:border-nx-line-hi hover:bg-nx-hover focus-visible:outline-none focus-visible:shadow-nx-focus"
                            >
                              {chipLabel}
                            </button>
                          </PopoverTrigger>
                          <PopoverContent
                            align="start"
                            className="w-[min(20rem,calc(100vw-2rem))] p-3"
                          >
                            <DefaultCalendarItemCard
                              row={row}
                              idx={idx}
                              columns={columns}
                              actionButtons={actionButtons}
                            />
                          </PopoverContent>
                        </Popover>
                      );
                    })}

                    {overflowCount > 0 && (
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="min-h-8 h-auto w-full justify-start px-1.5 py-1 text-[11px] font-semibold text-nx-accent"
                          >
                            {t("crud.calendar.moreItems", {
                              count: overflowCount,
                              defaultValue: `+${overflowCount} more`,
                            })}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent
                          align="start"
                          className="w-[min(20rem,calc(100vw-2rem))] space-y-2 p-3"
                        >
                          <div className="border-b border-nx-line pb-2 text-xs font-semibold text-nx-ink tabular-nums">
                            {t("crud.calendar.dayAgenda", {
                              date: formatCalendarDayHeading(cell.dateKey, intlLocale),
                              defaultValue: `Schedule for ${formatCalendarDayHeading(cell.dateKey, intlLocale)}`,
                            })}
                          </div>
                          <div className="space-y-2">
                            {cellItems.map((row: any, idx) => {
                              const rowKey = String(row?.id ?? idx);
                              const actionButtons = renderRowActionButtons
                                ? renderRowActionButtons(row)
                                : null;
                              if (renderCalendarItem) {
                                return (
                                  <div key={rowKey}>
                                    {renderCalendarItem(row, actionButtons, idx)}
                                  </div>
                                );
                              }
                              return (
                                <DefaultCalendarItemCard
                                  key={rowKey}
                                  row={row}
                                  idx={idx}
                                  columns={columns}
                                  actionButtons={actionButtons}
                                />
                              );
                            })}
                          </div>
                        </PopoverContent>
                      </Popover>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Mobile (< md) chronological agenda fallback */}
        <div className="space-y-3 md:hidden">
          {mobileMonthDays.length === 0 ? (
            <div className="rounded-nx-lg border border-nx-line bg-nx-surface p-8">
              {emptyState || (
                <EmptyState
                  bare
                  icon={Inbox}
                  title={t("crud.calendar.noEventsThisMonth", {
                    defaultValue: "No items scheduled for this month",
                  })}
                />
              )}
            </div>
          ) : (
            mobileMonthDays.map((cell) => {
              const cellItems = itemsByIsoDay.get(cell.dateKey) ?? [];
              const isToday = cell.dateKey === todayKey;
              return (
                <Card
                  key={cell.dateKey}
                  className={cn(
                    "space-y-2.5 rounded-nx-lg border border-nx-line bg-nx-surface p-3.5",
                    isToday &&
                      "border-[color:color-mix(in_srgb,var(--nx-accent)_30%,transparent)] bg-nx-accent-wash",
                  )}
                >
                  <div className="flex items-center justify-between border-b border-nx-line pb-2">
                    <span className="text-xs font-semibold text-nx-ink tabular-nums">
                      {formatCalendarDayHeading(cell.dateKey, intlLocale)}
                    </span>
                    <Badge variant={isToday ? "accent" : "outline"} className="tabular-nums">
                      {t("crud.calendar.itemsCount", {
                        count: cellItems.length,
                        defaultValue: `${cellItems.length} items`,
                      })}
                    </Badge>
                  </div>
                  <div className="space-y-2">
                    {cellItems.map((row: any, idx) => {
                      const rowKey = String(row?.id ?? idx);
                      const actionButtons = renderRowActionButtons
                        ? renderRowActionButtons(row)
                        : null;
                      if (renderCalendarItem) {
                        return (
                          <div key={rowKey}>{renderCalendarItem(row, actionButtons, idx)}</div>
                        );
                      }
                      return (
                        <DefaultCalendarItemCard
                          key={rowKey}
                          row={row}
                          idx={idx}
                          columns={columns}
                          actionButtons={actionButtons}
                        />
                      );
                    })}
                  </div>
                </Card>
              );
            })
          )}
        </div>
      </div>
    );
  }

  return (
    <div dir={direction} className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      {groups.size === 0 ? (
        <div className="col-span-full rounded-nx-lg border border-nx-line bg-nx-surface p-8">
          {emptyState || <EmptyState bare icon={Inbox} title={resolvedEmptyLabel} />}
        </div>
      ) : (
        Array.from(groups.entries()).map(([dateLabel, dateItems]) => (
          <Card
            key={dateLabel}
            className="space-y-3 rounded-nx-lg border border-nx-line bg-nx-surface p-4"
          >
            <div className="flex items-center justify-between border-b border-nx-line pb-2">
              <span className="text-sm font-semibold text-nx-ink tabular-nums">{dateLabel}</span>
              <Badge variant="outline" className="text-xs font-normal text-nx-ink-3 tabular-nums">
                {t("crud.calendar.itemsCount", {
                  count: dateItems.length,
                  defaultValue: `${dateItems.length} items`,
                })}
              </Badge>
            </div>
            <div className="space-y-2">
              {dateItems.map((row: any, idx) => {
                const rowKey = String(row?.id ?? idx);
                const actionButtons = renderRowActionButtons ? renderRowActionButtons(row) : null;
                if (renderCalendarItem) {
                  return <div key={rowKey}>{renderCalendarItem(row, actionButtons, idx)}</div>;
                }
                return (
                  <DefaultCalendarItemCard
                    key={rowKey}
                    row={row}
                    idx={idx}
                    columns={columns}
                    actionButtons={actionButtons}
                  />
                );
              })}
            </div>
          </Card>
        ))
      )}
    </div>
  );
}

export const CrudCalendarSection = memo(
  CrudCalendarSectionInner,
) as typeof CrudCalendarSectionInner;
