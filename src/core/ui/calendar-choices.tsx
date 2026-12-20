"use client";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@core/common/utils";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "./button";

export function CalendarChoices({
  viewMode,
  currentDate,
  months,
  onChoose,
  controlButtonStyles,
  yearRangeStart,
  navigateYearRange,
}: {
  viewMode: "month" | "year";
  currentDate: Date;
  months: string[];
  onChoose: (date: Date) => void;
  controlButtonStyles: string;
  yearRangeStart: number;
  navigateYearRange: (step: "prev" | "next") => void;
}) {
  const { t, direction } = useI18n();

  function handleMonthSelect(index: number) {
    const date = new Date(currentDate);
    date.setDate(1);
    date.setMonth(index);
    onChoose(date);
  }
  function handleYearSelect(year: number) {
    const date = new Date(currentDate);
    date.setDate(1);
    date.setFullYear(year);
    onChoose(date);
  }
  const PrevIcon = direction === "rtl" ? ChevronRight : ChevronLeft;
  const NextIcon = direction === "rtl" ? ChevronLeft : ChevronRight;
  return (
    <>
      {" "}
      {viewMode === "month" && (
        <div className="grid grid-cols-3 gap-2" role="listbox" aria-label={t("common.selectMonth")}>
          {months.map((month, index) => {
            const isSelected = currentDate.getMonth() === index;
            return (
              <Button
                key={index}
                type="button"
                variant="ghost"
                onClick={() => handleMonthSelect(index)}

                className={cn(
                  "h-12 w-full rounded-nx-control px-3 text-sm font-medium",
                  "transition-[color,background-color] duration-nx-micro ease-nx-enter motion-reduce:transition-none",
                  "focus-visible:shadow-nx-focus focus-visible:outline-none",
                  isSelected
                    ? "bg-nx-accent-fill font-semibold text-nx-on-fill hover:bg-nx-accent-fill hover:text-nx-on-fill"
                    : "text-nx-ink hover:bg-nx-hover",
                )}
                role="option"
                aria-selected={isSelected}
                aria-label={month}
              >
                {month}
              </Button>
            );
          })}
        </div>
      )}
      {viewMode === "year" && (
        <>
          <div
            className="mb-2 grid grid-cols-4 gap-2"
            role="listbox"
            aria-label={t("common.selectYear")}
          >
            {Array.from({ length: 12 }, (_, i) => {
              const year = yearRangeStart + i;
              const isSelected = currentDate.getFullYear() === year;
              const isCurrentYear = new Date().getFullYear() === year;
              return (
                <Button
                  key={year}
                  type="button"
                  variant="ghost"
                  onClick={() => handleYearSelect(year)}

                  className={cn(
                    "h-12 w-full rounded-nx-control px-3 text-sm font-medium tabular-nums",
                    "transition-[color,background-color,box-shadow] duration-nx-micro ease-nx-enter motion-reduce:transition-none",
                    "focus-visible:shadow-nx-focus focus-visible:outline-none",
                    isSelected
                      ? "bg-nx-accent-fill font-semibold text-nx-on-fill hover:bg-nx-accent-fill hover:text-nx-on-fill"
                      : isCurrentYear
                        ? // the current year gets the same lit edge as today
                          // in the day grid — one language for "you are here"
                          "font-semibold text-nx-accent shadow-[inset_0_0_0_1px_var(--nx-accent)] hover:bg-nx-accent-wash"
                        : "text-nx-ink hover:bg-nx-hover",
                  )}
                  role="option"
                  aria-selected={isSelected}
                  aria-label={year.toString()}
                >
                  {year}
                </Button>
              );
            })}
          </div>
          {/* Range stepper — the arrows are the SAME RTL-aware icons the
                month nav uses, not `←`/`→` glyphs picked by a direction
                ternary. Digits are tabular so the two ranges stay the same
                width as the decade rolls. */}
          <div className="mt-2 flex items-center justify-between gap-2 border-t border-nx-line pt-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => navigateYearRange("prev")}

              className={cn(
                controlButtonStyles,
                "h-8 gap-1 px-2 py-1 text-xs tabular-nums text-nx-ink-2 hover:text-nx-ink",
              )}
              aria-label={`${yearRangeStart - 12} - ${yearRangeStart - 1}`}
            >
              <PrevIcon className="h-3 w-3" aria-hidden="true" />
              {yearRangeStart - 12} – {yearRangeStart - 1}
            </Button>
            <span className="text-xs tabular-nums text-nx-ink-2" aria-live="polite">
              {yearRangeStart} – {yearRangeStart + 11}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => navigateYearRange("next")}

              className={cn(
                controlButtonStyles,
                "h-8 gap-1 px-2 py-1 text-xs tabular-nums text-nx-ink-2 hover:text-nx-ink",
              )}
              aria-label={`${yearRangeStart + 12} - ${yearRangeStart + 23}`}
            >
              {yearRangeStart + 12} – {yearRangeStart + 23}
              <NextIcon className="h-3 w-3" aria-hidden="true" />
            </Button>
          </div>
        </>
      )}
    </>
  );
}
