"use client";

import * as React from "react";
import { AlertCircle, Calendar, Clock } from "lucide-react";
import { Card } from "@core/ui/card";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Badge } from "@core/ui/badge";
import { Alert, AlertDescription } from "@core/ui/alert";
import { TimezonePicker } from "@core/ui/timezone-picker";
import { useI18n } from "@core/providers/i18n-provider";
import { cn, resolveIntlLocale } from "@core/common/utils";
import { getBrowserLocalTimeZoneId, isValidTimeZoneId } from "@core/utils/timezone";

export interface WeekdayOption {
  /** 0 = Sunday .. 6 = Saturday */
  day: number;
  en: string;
  ar: string;
  shortEn: string;
  shortAr: string;
}

export const WEEKDAYS: WeekdayOption[] = [
  { day: 0, en: "Sunday", ar: "الأحد", shortEn: "Sun", shortAr: "أحد" },
  { day: 1, en: "Monday", ar: "الإثنين", shortEn: "Mon", shortAr: "إثنين" },
  { day: 2, en: "Tuesday", ar: "الثلاثاء", shortEn: "Tue", shortAr: "ثلاثاء" },
  { day: 3, en: "Wednesday", ar: "الأربعاء", shortEn: "Wed", shortAr: "أربعاء" },
  { day: 4, en: "Thursday", ar: "الخميس", shortEn: "Thu", shortAr: "خميس" },
  { day: 5, en: "Friday", ar: "الجمعة", shortEn: "Fri", shortAr: "جمعة" },
  { day: 6, en: "Saturday", ar: "السبت", shortEn: "Sat", shortAr: "سبت" },
];

function formatDaysList(days: number[], locale: "en" | "ar"): string {
  const sorted = [...days].sort((a, b) => a - b);
  const intl = new Intl.DateTimeFormat(resolveIntlLocale(locale), {
    weekday: "long",
    timeZone: "UTC",
  });
  const names = sorted
    .filter((d) => d >= 0 && d <= 6)
    .map((d) => intl.format(new Date(Date.UTC(2026, 0, 4 + d))));
  return new Intl.ListFormat(resolveIntlLocale(locale), {
    style: "short",
    type: "unit",
  }).format(names);
}

export function formatWeeklyScheduleEn(
  days: number[],
  startTime: string,
  endTime: string,
  timeZoneId: string,
): string {
  if (!days.length || !startTime || !endTime) return "";
  const tz = timeZoneId ? ` (${timeZoneId})` : "";
  return `${formatDaysList(days, "en")} ${startTime} - ${endTime}${tz}`;
}

export function formatWeeklyScheduleAr(
  days: number[],
  startTime: string,
  endTime: string,
  timeZoneId: string,
): string {
  if (!days.length || !startTime || !endTime) return "";
  const tz = timeZoneId ? ` (${timeZoneId})` : "";
  return `${formatDaysList(days, "ar")} ${startTime} - ${endTime}${tz}`;
}

export function isValidTimeRange(start: string, end: string): boolean {
  if (!start || !end) return true;
  return end > start;
}

export interface WeeklyScheduleValue {
  daysOfWeek: number[];
  startTime: string;
  endTime: string;
  timeZoneId: string;
  descriptionEn: string;
  descriptionAr: string;
  isValid: boolean;
}

export interface WeeklySchedulePickerProps {
  initialDaysOfWeek?: number[] | null;
  initialStartTime?: string | null;
  initialEndTime?: string | null;
  initialTimeZoneId?: string | null;
  initialDescriptionEn?: string | null;
  initialDescriptionAr?: string | null;
  /** Authoritative tenant/site IANA timezone default (validated via `@core/utils/timezone`). */
  timeZoneId?: string;
  /** Optional override to allow switching timezone inline using `@core/ui/timezone-picker`. */
  allowTimeZoneChange?: boolean;
  disabled?: boolean;
  className?: string;
  onChange: (value: WeeklyScheduleValue) => void;
}

function resolveDefaultTimeZone(initialTimeZoneId?: string | null, timeZoneId?: string): string {
  if (initialTimeZoneId && isValidTimeZoneId(initialTimeZoneId)) {
    return initialTimeZoneId;
  }
  if (timeZoneId && isValidTimeZoneId(timeZoneId)) {
    return timeZoneId;
  }
  const browserTz = getBrowserLocalTimeZoneId();
  return isValidTimeZoneId(browserTz) ? browserTz : "UTC";
}

/**
 * Reusable Core weekly schedule picker with IANA timezone validation,
 * `@core/ui/*` primitives, WCAG AAA contrast (`text-nx-on-fill` on accent), and EN/AR parity.
 */
export function WeeklySchedulePicker({
  initialDaysOfWeek,
  initialStartTime,
  initialEndTime,
  initialTimeZoneId,
  initialDescriptionEn,
  initialDescriptionAr,
  timeZoneId,
  allowTimeZoneChange = false,
  disabled = false,
  className,
  onChange,
}: WeeklySchedulePickerProps) {
  const { t, language, direction } = useI18n();
  const intlLocale = resolveIntlLocale(language);

  const [selectedDays, setSelectedDays] = React.useState<number[]>(() =>
    initialDaysOfWeek ? [...initialDaysOfWeek].sort((a, b) => a - b) : [],
  );
  const [startTime, setStartTime] = React.useState<string>(() => initialStartTime || "");
  const [endTime, setEndTime] = React.useState<string>(() => initialEndTime || "");
  const [selectedTimeZone, setSelectedTimeZone] = React.useState<string>(
    () => initialTimeZoneId || timeZoneId || resolveDefaultTimeZone(initialTimeZoneId, timeZoneId),
  );

  const effectiveTimeZone =
    selectedTimeZone || resolveDefaultTimeZone(initialTimeZoneId, timeZoneId);
  const timeZoneValid = isValidTimeZoneId(effectiveTimeZone);
  const timeRangeValid = isValidTimeRange(startTime, endTime);
  const generatedDescEn = formatWeeklyScheduleEn(
    selectedDays,
    startTime,
    endTime,
    effectiveTimeZone,
  );
  const generatedDescAr = formatWeeklyScheduleAr(
    selectedDays,
    startTime,
    endTime,
    effectiveTimeZone,
  );

  const hasPartialSchedule = selectedDays.length > 0 || Boolean(startTime) || Boolean(endTime);
  const isValid =
    timeZoneValid &&
    (!hasPartialSchedule ||
      (selectedDays.length > 0 && Boolean(startTime) && Boolean(endTime) && timeRangeValid));

  const onChangeRef = React.useRef(onChange);
  React.useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const lastSnapshotRef = React.useRef<string>("");
  React.useEffect(() => {
    const payload: WeeklyScheduleValue = {
      daysOfWeek: selectedDays,
      startTime,
      endTime,
      timeZoneId: effectiveTimeZone,
      descriptionEn: generatedDescEn || initialDescriptionEn || "",
      descriptionAr: generatedDescAr || initialDescriptionAr || "",
      isValid,
    };
    const serialized = JSON.stringify(payload);
    if (serialized !== lastSnapshotRef.current) {
      lastSnapshotRef.current = serialized;
      onChangeRef.current(payload);
    }
  }, [
    selectedDays,
    startTime,
    endTime,
    effectiveTimeZone,
    generatedDescEn,
    generatedDescAr,
    initialDescriptionEn,
    initialDescriptionAr,
    isValid,
  ]);

  const localizedWeekdays = React.useMemo(() => {
    const shortFmt = new Intl.DateTimeFormat(intlLocale, {
      weekday: "short",
      timeZone: "UTC",
    });
    const longFmt = new Intl.DateTimeFormat(intlLocale, {
      weekday: "long",
      timeZone: "UTC",
    });
    return WEEKDAYS.map((w) => {
      const date = new Date(Date.UTC(2026, 0, 4 + w.day));
      return {
        day: w.day,
        shortLabel: shortFmt.format(date),
        longLabel: longFmt.format(date),
      };
    });
  }, [intlLocale]);

  const toggleDay = (day: number) => {
    if (disabled) return;
    setSelectedDays((prev) => {
      const exists = prev.includes(day);
      const next = exists ? prev.filter((d) => d !== day) : [...prev, day];
      return next.sort((a, b) => a - b);
    });
  };

  const startInputId = React.useId();
  const endInputId = React.useId();

  return (
    <Card
      dir={direction}
      className={cn("space-y-4 border-nx-line bg-nx-raised p-4 text-nx-ink", className)}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-nx-ink-2">
          <Calendar className="h-3.5 w-3.5 text-nx-accent" aria-hidden="true" />
          <span>{t("components.weeklySchedule.title", { defaultValue: "Weekly Schedule" })}</span>
        </div>

        {allowTimeZoneChange ? (
          <div className="w-full sm:w-64">
            <TimezonePicker
              value={effectiveTimeZone}
              onChange={setSelectedTimeZone}
              disabled={disabled}
            />
          </div>
        ) : (
          <Badge
            variant={timeZoneValid ? "neutral" : "destructive"}
            className="gap-1.5 rounded-full font-mono"
          >
            <Clock className="h-3 w-3" aria-hidden="true" />
            <span dir="ltr">{effectiveTimeZone}</span>
          </Badge>
        )}
      </div>

      {/* Weekday Selector */}
      <fieldset className="space-y-2 border-0 p-0 m-0">
        <legend className="text-xs font-medium text-nx-ink-2 mb-2">
          {t("components.weeklySchedule.selectDays", { defaultValue: "Select days" })}
        </legend>
        <div className="flex flex-wrap gap-1.5">
          {localizedWeekdays.map((w) => {
            const isSelected = selectedDays.includes(w.day);
            return (
              <button
                key={w.day}
                type="button"
                disabled={disabled}
                aria-pressed={isSelected}
                aria-label={w.longLabel}
                title={w.longLabel}
                onClick={() => toggleDay(w.day)}
                className={cn(
                  "min-h-8 rounded-nx-control border px-3 py-1 text-xs font-semibold transition-colors duration-nx-micro ease-nx-enter focus-visible:outline-none focus-visible:shadow-nx-focus disabled:pointer-events-none disabled:opacity-60 motion-reduce:transition-none",
                  isSelected
                    ? "border-nx-accent-fill bg-nx-accent-fill text-nx-on-fill"
                    : "border-nx-line bg-nx-surface text-nx-ink hover:border-nx-line-hi hover:bg-nx-hover",
                )}
              >
                {w.shortLabel}
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Start and End Times */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor={startInputId} className="text-xs text-nx-ink-2">
            {t("components.weeklySchedule.startTime", { defaultValue: "Start time" })}
          </Label>
          <Input
            id={startInputId}
            type="time"
            disabled={disabled}
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            className="font-mono tabular-nums"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={endInputId} className="text-xs text-nx-ink-2">
            {t("components.weeklySchedule.endTime", { defaultValue: "End time" })}
          </Label>
          <Input
            id={endInputId}
            type="time"
            disabled={disabled}
            value={endTime}
            aria-invalid={!timeRangeValid || undefined}
            onChange={(e) => setEndTime(e.target.value)}
            className={cn(
              "font-mono tabular-nums",
              !timeRangeValid && "border-destructive focus-visible:ring-destructive",
            )}
          />
        </div>
      </div>

      {/* Validation Alerts */}
      {!timeZoneValid && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
          <AlertDescription className="text-xs">
            {t("components.weeklySchedule.invalidTimeZone", {
              defaultValue: "Invalid IANA time zone.",
            })}
          </AlertDescription>
        </Alert>
      )}

      {!timeRangeValid && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
          <AlertDescription className="text-xs">
            {t("components.weeklySchedule.invalidTimeRange", {
              defaultValue: "End time must be after start time.",
            })}
          </AlertDescription>
        </Alert>
      )}

      {/* Bilingual Live Preview */}
      {(generatedDescEn || generatedDescAr || initialDescriptionEn || initialDescriptionAr) && (
        <div className="space-y-1.5 rounded-nx-md border border-nx-line bg-nx-surface p-3 text-xs">
          <div className="text-[11px] font-semibold text-nx-ink-3">
            {t("components.weeklySchedule.preview", { defaultValue: "Schedule preview" })}
          </div>
          {(generatedDescEn || initialDescriptionEn) && (
            <div dir="ltr" className="flex items-baseline gap-2">
              <span className="font-mono text-[max(11px,0.6875rem)] text-nx-ink-3">EN:</span>
              <span className={generatedDescEn ? "font-medium text-nx-ink" : "text-nx-ink-2"}>
                {generatedDescEn || initialDescriptionEn}
              </span>
            </div>
          )}
          {(generatedDescAr || initialDescriptionAr) && (
            <div dir="rtl" className="flex items-baseline gap-2">
              <span className="font-mono text-[max(11px,0.6875rem)] text-nx-ink-3">AR:</span>
              <span className={generatedDescAr ? "font-medium text-nx-ink" : "text-nx-ink-2"}>
                {generatedDescAr || initialDescriptionAr}
              </span>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
