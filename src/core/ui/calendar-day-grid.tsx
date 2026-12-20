"use client";
import React, { useEffect, useCallback, useMemo, useRef } from "react";

import { cn, resolveIntlLocale } from "@core/common/utils";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "./button";
import type { CalendarVariant } from "./custom-calendar";
import {
  formatDateLocal,
  getWeekDays,
  monthCells,
  monthDay,
  monthLength,
  nearestDay,
  sameMonth,
} from "./calendar-dates";
type GridProps = {
  currentDate: Date;
  selectedDate: Date | null;
  focusedDate: number | null;
  variant: CalendarVariant;
  months: string[];
  focusOnOpen: boolean;
  isDisabledDate: (date: Date) => boolean;
  onSelect: (date: Date, confirm: boolean) => void;
  onMove: (date: Date) => void;
  navigateMonth: (step: "prev" | "next") => void;
};

export function CalendarDayGrid({
  currentDate,
  selectedDate,
  focusedDate,
  variant,
  months,
  focusOnOpen,
  isDisabledDate,
  onSelect,
  onMove,
  navigateMonth,
}: GridProps) {
  const { t, language, direction } = useI18n();
  const locale = resolveIntlLocale(language);
  const gridRef = useRef<HTMLTableSectionElement>(null);
  const weekDays = useMemo(() => getWeekDays(locale), [locale]);
  const cells = useMemo(() => monthCells(currentDate, locale), [currentDate, locale]);
  const [today, setToday] = React.useState(() => new Date());
  useEffect(() => {
    const tomorrow = monthDay(today, today.getDate() + 1);
    const timer = window.setTimeout(
      () => setToday(new Date()),
      Math.max(0, tomorrow.getTime() - Date.now()),
    );
    return () => window.clearTimeout(timer);
  }, [today]);
  const initial = selectedDate && sameMonth(currentDate, selectedDate) ? selectedDate : today;
  const preferred = focusedDate ?? (sameMonth(currentDate, initial) ? initial.getDate() : 1);
  const rovingDay = nearestDay(currentDate, preferred, isDisabledDate);

  const getButtonStyles = useCallback(
    (isSelected = false, isToday = false, isOtherMonth = false, isDisabled = false) => {
      const baseStyles = cn(
        "flex h-10 w-10 items-center justify-center rounded-nx-sm text-sm tabular-nums",
        "transition-[color,background-color,box-shadow] duration-nx-micro ease-nx-enter motion-reduce:transition-none",
        "focus-visible:outline-none focus-visible:shadow-nx-focus",
        "disabled:cursor-not-allowed disabled:hover:bg-transparent",
      );

      if (isDisabled) {
        return cn(baseStyles, "text-nx-ink-3 line-through decoration-1");
      }

      if (isSelected) {
        return cn(
          baseStyles,
          "bg-nx-accent-fill font-semibold text-nx-on-fill",
          // the signature glow — the selected day is elegant's ONE lit element
          variant === "elegant" ? "shadow-nx-glow" : "",
        );
      }

      if (isToday) {
        return cn(
          baseStyles,
          "font-semibold text-nx-accent shadow-[inset_0_0_0_1px_var(--nx-accent)] hover:bg-nx-accent-wash",
        );
      }

      if (isOtherMonth) {
        return cn(baseStyles, "text-nx-ink-3 hover:bg-nx-hover hover:text-nx-ink-2");
      }

      return cn(baseStyles, "text-nx-ink hover:bg-nx-hover");
    },
    [variant],
  );

  // A focused cell can disappear at a month boundary. Reclaim focus only
  // when this grid owned it and the browser has parked it on the body.
  const gridOwnsFocusRef = useRef(false);

  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;

    const cell = grid.querySelector<HTMLElement>(
      `[data-day="${rovingDay}"]:not([data-other-month])`,
    );
    if (!cell) return;

    const active = document.activeElement;
    const focusIsInGrid = !!active && grid.contains(active);
    if (focusIsInGrid) gridOwnsFocusRef.current = true;

    const shouldTakeFocusOnOpen = focusOnOpen && !gridOwnsFocusRef.current;
    const mayReclaimFocus =
      gridOwnsFocusRef.current && (focusIsInGrid || !active || active === document.body);
    if (!shouldTakeFocusOnOpen && !mayReclaimFocus) return;

    gridOwnsFocusRef.current = true;

    if (cell.hasAttribute("disabled")) {
      // When the whole month is unavailable, keep keyboard users in the picker.
      grid
        .closest("[data-calendar-content]")
        ?.querySelector<HTMLElement>("[aria-expanded]")
        ?.focus();
    } else if (active !== cell) cell.focus();
  }, [focusOnOpen, rovingDay, currentDate]);

  function handleKeyDown(event: React.KeyboardEvent<HTMLElement>) {
    if (event.defaultPrevented) return;
    const rtl = direction === "rtl";
    let day = rovingDay;
    switch (event.key) {
      case "ArrowLeft":
        day += rtl ? 1 : -1;
        break;
      case "ArrowRight":
        day += rtl ? -1 : 1;
        break;
      case "ArrowUp":
        day -= 7;
        break;
      case "ArrowDown":
        day += 7;
        break;
      case "Home":
        day = 1;
        break;
      case "End":
        day = monthLength(currentDate);
        break;
      case "PageUp":
      case "PageDown":
        event.preventDefault();
        navigateMonth(event.key === "PageUp" ? "prev" : "next");
        return;
      case "Enter":
      case " ":
        event.preventDefault();
        onSelect(monthDay(currentDate, rovingDay), true);
        return;
      default:
        return;
    }
    event.preventDefault();
    const target = monthDay(currentDate, day);
    if (!sameMonth(currentDate, target)) {
      onMove(target);
      return;
    }
    onSelect(target, false);
  }

  return (
    <table
      className="block w-full"
      role="grid"
      aria-label={months[currentDate.getMonth()] + " " + currentDate.getFullYear()}
    >
      {/* Week Days */}
      <thead className="block">
        <tr className="mb-2 grid grid-cols-7 gap-1">
          {weekDays.map((day, index) => (
            <th
              key={index}
              className="flex h-10 w-10 items-center justify-center text-xs font-medium text-nx-ink-3"

              aria-label={day}
            >
              {day}
            </th>
          ))}
        </tr>
      </thead>

      {/* Calendar Days */}
      <tbody ref={gridRef} className="grid gap-1">
        {Array.from({ length: cells.length / 7 }, (_, week) => (
          <tr key={week} className="grid grid-cols-7 gap-1">
            {cells.slice(week * 7, week * 7 + 7).map((date) => {
              const day = date.getDate();
              const other = !sameMonth(date, currentDate);
              const selected =
                !other &&
                !!selectedDate &&
                sameMonth(date, selectedDate) &&
                day === selectedDate.getDate();
              const isToday = !other && sameMonth(date, today) && day === today.getDate();
              const disabled = isDisabledDate(date);
              const monthLabel = months[date.getMonth()] + " " + date.getFullYear();
              const label = other
                ? day +
                  " " +
                  (date < currentDate ? t("common.ofPreviousMonth") : t("common.ofNextMonth")) +
                  ", " +
                  monthLabel
                : day + " " + monthLabel + (isToday ? ", " + t("common.today") : "");
              return (
                <td key={formatDateLocal(date)} role="presentation" className="p-0">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => onSelect(date, false)}
                    onDoubleClick={() => onSelect(date, true)}
                    className={cn(
                      getButtonStyles(selected, isToday, other, disabled),
                      selected && "hover:bg-nx-accent-fill hover:text-nx-on-fill",
                    )}
                    aria-label={label}
                    aria-current={selected ? "date" : undefined}
                    aria-disabled={disabled || undefined}
                    disabled={disabled}
                    role="gridcell"
                    onKeyDown={handleKeyDown}
                    tabIndex={!other && day === rovingDay ? 0 : -1}
                    data-day={day}
                    data-other-month={other ? "true" : undefined}
                  >
                    {day}
                  </Button>
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
