"use client";
import { useState, useCallback, useMemo, useId } from "react";
import { ChevronLeft, ChevronRight, Calendar, Clock } from "lucide-react";
import { cn } from "@core/common/utils";
import { useSettings } from "@core/providers/settings-provider";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "./button";
import { Input } from "./input";
import { CalendarChoices } from "./calendar-choices";
import { CalendarDayGrid } from "./calendar-day-grid";
import { parseDateSafe, formatDateLocal, sameMonth } from "./calendar-dates";
// Wave C collapse: 6 calendar skins reduce to "default" (the nexus token
// treatment) and "elegant" (the accent take — accent-washed header, the
// signature glow on the selected day). The retired skins were the same grid
// with different wallpaper, so they all read nearest to "default".
export type CalendarVariant = "default" | "elegant";

const LEGACY_CALENDAR_VARIANT: Partial<Record<string, CalendarVariant>> = {
  modern: "default",
  glass: "default",
  minimal: "default",
  dark: "default",
};

// Stored settings can hold values the map no longer knows; unknowns fall back
// to "default" so first paint is always a styled calendar.
export const resolveCalendarVariant = (value: string | null | undefined): CalendarVariant => {
  if (value === "default" || value === "elegant") return value;
  return (value && LEGACY_CALENDAR_VARIANT[value]) || "default";
};

interface CustomCalendarProps {
  value?: string;
  onChange?: (value: string) => void;
  onClose?: () => void;
  type?: "date" | "datetime-local";
  className?: string;
  /** Earliest selectable day (any parseable date string). Additive — undefined keeps every day selectable. */
  minDate?: string;
  /** Latest selectable day (any parseable date string). Additive — undefined keeps every day selectable. */
  maxDate?: string;
  /** Per-day veto for booking-style rules the min/max window cannot express. */
  isDateDisabled?: (date: Date) => boolean;
  /**
   * Move focus into the day grid when this calendar mounts.
   *
   * Opt-in, and `false` by default, because the two consumers are not the same
   * shape. `DatePicker` mounts this component only while its panel is open and
   * portals it to `document.body` — there, taking focus is the whole fix (see
   * the `rovingDay` and focus-management comments below). The Settings preview
   * stage renders a calendar permanently inline as page content; grabbing focus
   * on mount there would hijack the page on every visit.
   */
  autoFocus?: boolean;
}

function initialTime(value: string, type: "date" | "datetime-local") {
  return type === "datetime-local"
    ? value.split("T")[1]?.split(":").slice(0, 2).join(":") || "12:00"
    : "12:00";
}
export function CustomCalendar({
  value = "",
  onChange,
  onClose,
  type = "date",
  className,
  minDate,
  maxDate,
  isDateDisabled,
  autoFocus = false,
}: CustomCalendarProps) {
  const { calendarStyle, borderRadius } = useSettings();
  const { t, direction } = useI18n();

  const variant = resolveCalendarVariant(calendarStyle);

  const [selectedDate, setSelectedDate] = useState(() => parseDateSafe(value));
  const [currentDate, setCurrentDate] = useState(() => selectedDate ?? new Date());
  const [selectedTime, setSelectedTime] = useState(() => initialTime(value, type));
  const [previous, setPrevious] = useState({ value, type });
  const [viewMode, setViewMode] = useState<"calendar" | "month" | "year">("calendar");
  const [focusedDate, setFocusedDate] = useState<number | null>(null);
  const timeInputId = useId();

  const [yearRangeStart, setYearRangeStart] = useState(() => currentDate.getFullYear() - 6);
  if (previous.value !== value || previous.type !== type) {
    setPrevious({ value, type });
    const date = parseDateSafe(value);
    if (date) setCurrentDate(date);
    setSelectedDate(date);
    setSelectedTime(initialTime(value, type));
    setViewMode("calendar");
    setFocusedDate(null);
  }
  // ── Selectable-range guard ──────────────────────────────
  // Day-granular: minDate clamps to the start of its day, maxDate to the end,
  // and the predicate gets the candidate day for booking-style veto rules.

  const minDateObj = useMemo(() => {
    const d = parseDateSafe(minDate);
    if (d) d.setHours(0, 0, 0, 0);
    return d;
  }, [minDate]);

  const maxDateObj = useMemo(() => {
    const d = parseDateSafe(maxDate);
    if (d) d.setHours(23, 59, 59, 999);
    return d;
  }, [maxDate]);

  const isDisabledDate = useCallback(
    (date: Date): boolean => {
      if (minDateObj && date < minDateObj) return true;
      if (maxDateObj && date > maxDateObj) return true;
      return isDateDisabled ? isDateDisabled(date) : false;
    },
    [minDateObj, maxDateObj, isDateDisabled],
  );

  const months = useMemo(
    () => [
      t("months.jan"),
      t("months.feb"),
      t("months.mar"),
      t("months.apr"),
      t("months.may"),
      t("months.jun"),
      t("months.jul"),
      t("months.aug"),
      t("months.sep"),
      t("months.oct"),
      t("months.nov"),
      t("months.dec"),
    ],
    [t],
  );
  // The Settings borderRadius, mapped onto the nx radius ladder — same ladder
  // as the trigger it drops out of, so the two corners agree.
  const borderRadiusClass = useMemo(() => {
    switch (borderRadius) {
      case "none":
        return "rounded-none";
      case "small":
        return "rounded-nx-sm";
      case "large":
      case "full":
        return "rounded-nx-lg";
      default:
        return "rounded-nx-md";
    }
  }, [borderRadius]);

  // The calendar surface. Border and shadow belong to the popover wrapper in
  // date-picker (the only consumer) — doubling them here drew a seam.
  const calendarStyles = useMemo(
    () => cn("w-full bg-nx-popover", borderRadiusClass),
    [borderRadiusClass],
  );

  const headerStyles =
    variant === "elegant"
      ? "p-4 border-b border-nx-line bg-nx-accent-wash"
      : "p-4 border-b border-nx-line";
  // The time field is a field: same sunken ground, 3:1 line-hi border,
  // hover lift, and lit edge as every Input in the product.
  const timeInputStyles = cn(
    "h-10 w-full rounded-nx-control border border-nx-line-hi bg-nx-ground px-3 py-2 text-sm tabular-nums text-nx-ink",
    "outline-none transition-[border-color,box-shadow] duration-nx-micro ease-nx-enter motion-reduce:transition-none",
    "hover:border-nx-ink-3 focus-visible:border-nx-accent focus-visible:shadow-nx-focus",
  );

  // Shared chrome for the header/nav/footer controls — same focus law as the
  // day grid, hover on the ink-derived tint, and a 32px minimum box so a month
  // step is a real pointer target rather than a 16px chevron.
  const controlButtonStyles =
    "inline-flex min-h-8 items-center justify-center rounded-nx-sm transition-colors duration-nx-micro ease-nx-enter motion-reduce:transition-none hover:bg-nx-hover focus-visible:outline-none focus-visible:shadow-nx-focus";

  function showDate(date: Date) {
    setCurrentDate(date);
    setFocusedDate(null);
    setViewMode("calendar");
  }
  function navigateMonth(step: "prev" | "next") {
    const date = new Date(currentDate);
    date.setDate(1);
    date.setMonth(date.getMonth() + (step === "prev" ? -1 : 1));
    showDate(date);
  }
  function moveToDate(date: Date) {
    if (!sameMonth(currentDate, date)) setCurrentDate(date);
    setFocusedDate(date.getDate());
  }
  function selectDate(date: Date, confirm: boolean) {
    if (isDisabledDate(date)) return;
    setSelectedDate(date);
    moveToDate(date);
    const formatted = formatDateLocal(date);
    onChange?.(type === "date" ? formatted : formatted + "T" + selectedTime);
    if (type === "date" || confirm) onClose?.();
  }
  function handleTimeChange(time: string) {
    setSelectedTime(time);
    if (selectedDate && !isDisabledDate(selectedDate))
      onChange?.(formatDateLocal(selectedDate) + "T" + time);
  }
  function handleMonthClick() {
    setViewMode("month");
    setFocusedDate(null);
  }
  function handleYearClick() {
    setYearRangeStart(currentDate.getFullYear() - 6);
    setViewMode("year");
    setFocusedDate(null);
  }
  const navigateYearRange = useCallback((direction: "prev" | "next") => {
    setYearRangeStart((prev) => (direction === "prev" ? prev - 12 : prev + 12));
  }, []);
  const PrevIcon = direction === "rtl" ? ChevronRight : ChevronLeft;
  const NextIcon = direction === "rtl" ? ChevronLeft : ChevronRight;

  return (
    <div
      onKeyDown={(event) => {
        if (event.defaultPrevented || event.key !== "Escape") return;
        event.preventDefault();
        if (viewMode !== "calendar") setViewMode("calendar");
        else onClose?.();
      }}
      dir={direction === "rtl" ? "rtl" : undefined}
      data-calendar-content="true"
      className={cn(calendarStyles, "h-full min-w-[320px]", className)}
      tabIndex={-1}
      role="application"
      aria-label={t("common.calendar")}
    >
      {/* Header */}
      <div className={headerStyles}>
        <div className="flex items-center justify-between">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => {
              if (viewMode === "year") {
                navigateYearRange("prev");
              } else {
                navigateMonth("prev");
              }
            }}
            className={cn(controlButtonStyles, "h-8 w-8 p-0 text-nx-ink-2 hover:text-nx-ink")}
            aria-label={
              viewMode === "year" ? t("common.previousYearRange") : t("common.previousMonth")
            }
          >
            <PrevIcon className="h-4 w-4" aria-hidden="true" />
          </Button>

          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-nx-accent" aria-hidden="true" />
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleMonthClick}
                className={cn(
                  controlButtonStyles,
                  "h-8 px-2 py-1 text-sm font-semibold text-nx-ink",
                )}
                aria-label={t("common.selectMonth")}
                aria-expanded={viewMode === "month"}
              >
                {months[currentDate.getMonth()]}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleYearClick}
                className={cn(
                  controlButtonStyles,
                  "h-8 px-2 py-1 text-sm font-semibold tabular-nums text-nx-ink",
                )}
                aria-label={t("common.selectYear")}
                aria-expanded={viewMode === "year"}
              >
                {currentDate.getFullYear()}
              </Button>
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => {
              if (viewMode === "year") {
                navigateYearRange("next");
              } else {
                navigateMonth("next");
              }
            }}
            className={cn(controlButtonStyles, "h-8 w-8 p-0 text-nx-ink-2 hover:text-nx-ink")}
            aria-label={viewMode === "year" ? t("common.nextYearRange") : t("common.nextMonth")}
          >
            <NextIcon className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </div>

      {/* Calendar/Month/Year View */}
      <div className="p-4">
        {viewMode === "calendar" ? (
          <CalendarDayGrid
            currentDate={currentDate}
            selectedDate={selectedDate}
            focusedDate={focusedDate}
            months={months}
            focusOnOpen={autoFocus}
            variant={variant}
            isDisabledDate={isDisabledDate}
            onSelect={selectDate}
            onMove={moveToDate}
            navigateMonth={navigateMonth}
          />
        ) : (
          <CalendarChoices
            viewMode={viewMode}
            currentDate={currentDate}
            months={months}
            onChoose={showDate}
            controlButtonStyles={controlButtonStyles}
            yearRangeStart={yearRangeStart}
            navigateYearRange={navigateYearRange}
          />
        )}
      </div>

      {/* Time Picker for datetime-local */}
      {type === "datetime-local" && (
        <div className="border-t border-nx-line p-4">
          <div className="mb-2 flex items-center gap-2">
            <Clock className="h-4 w-4 text-nx-accent" aria-hidden="true" />
            <label htmlFor={timeInputId} className="text-sm font-medium text-nx-ink">
              {t("common.time")}
            </label>
          </div>
          <Input
            id={timeInputId}
            type="time"
            value={selectedTime}
            onChange={(e) => handleTimeChange(e.target.value)}
            className={timeInputStyles}
            aria-label={t("common.selectTime")}
          />
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex justify-end gap-2 border-t border-nx-line p-4">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onClose}

          className={cn(controlButtonStyles, "px-3 py-1.5 text-sm text-nx-ink-2 hover:text-nx-ink")}
          aria-label={t("common.cancel")}
        >
          {t("common.cancel")}
        </Button>
        {type === "datetime-local" && (
          <Button
            type="button"
            variant="default"
            size="sm"
            onClick={() => {
              if (selectedDate && !isDisabledDate(selectedDate)) {
                const dateString = `${formatDateLocal(selectedDate)}T${selectedTime}`;
                onChange?.(dateString);
              }
              onClose?.();
            }}

            className="min-h-8 px-3 py-1.5 text-sm"
            aria-label={t("common.ok")}
          >
            {t("common.ok")}
          </Button>
        )}
      </div>
    </div>
  );
}
