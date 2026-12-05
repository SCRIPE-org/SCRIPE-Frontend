"use client";

import React from "react";
import { cn, parseUtcDate, resolveIntlLocale } from "@core/common/utils";
import { useCrudI18n } from "../hooks/useCrudI18n";
import { EMPTY_CELL_FALLBACK } from "./cellConstants";

/** Display format presets for {@link CellDate}. */
export type CellDateFormat = "short" | "medium" | "datetime" | "relative" | "time";

/** Props for {@link CellDate}. */
export interface CellDateProps {
  /** ISO timestamp, Date, or epoch ms */
  value: string | Date | number | null | undefined;
  /** Formatting mode (default: `"medium"`) */
  format?: CellDateFormat;
  /** Authoritative IANA timezone (e.g. `"Asia/Riyadh"`) */
  timeZone?: string;
  /** Explicit locale override; defaults to `resolveIntlLocale(i18n.language)` */
  locale?: string;
  /** Optional subtle leading icon (e.g. `<Calendar className="size-3.5" />`) */
  leadingIcon?: React.ReactNode;
  /** Fallback when nullish/invalid (default: `"—"`) */
  fallback?: React.ReactNode;
  /** Muted secondary color (`text-nx-ink-3` vs `text-nx-ink-2`) */
  muted?: boolean;
  className?: string;
}

function parseDateValue(value: string | Date | number | null | undefined): Date | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "number") {
    if (!Number.isFinite(value)) return null;
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  return parseUtcDate(value);
}

function formatRelativeTime(date: Date, locale: string): string {
  const diffSeconds = Math.round((date.getTime() - Date.now()) / 1000);
  const absSeconds = Math.abs(diffSeconds);
  try {
    const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
    if (absSeconds < 60) return rtf.format(diffSeconds, "second");
    const diffMinutes = Math.round(diffSeconds / 60);
    if (Math.abs(diffMinutes) < 60) return rtf.format(diffMinutes, "minute");
    const diffHours = Math.round(diffMinutes / 60);
    if (Math.abs(diffHours) < 24) return rtf.format(diffHours, "hour");
    const diffDays = Math.round(diffHours / 24);
    if (Math.abs(diffDays) < 30) return rtf.format(diffDays, "day");
    const diffMonths = Math.round(diffDays / 30);
    if (Math.abs(diffMonths) < 12) return rtf.format(diffMonths, "month");
    return rtf.format(Math.round(diffDays / 365), "year");
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

function formatDateDisplay(
  date: Date,
  format: CellDateFormat,
  locale: string,
  timeZone?: string,
): string {
  if (format === "relative") {
    return formatRelativeTime(date, locale);
  }
  try {
    const options: Intl.DateTimeFormatOptions = {
      ...(timeZone ? { timeZone } : {}),
    };
    if (format === "short") {
      options.dateStyle = "short";
    } else if (format === "datetime") {
      options.dateStyle = "medium";
      options.timeStyle = "short";
    } else if (format === "time") {
      options.timeStyle = "short";
    } else {
      options.dateStyle = "medium";
    }
    return new Intl.DateTimeFormat(locale, options).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

/**
 * Renders a timezone- and locale-aware semantic `<time>` cell with optional leading icon.
 */
export function CellDate({
  value,
  format = "medium",
  timeZone,
  locale,
  leadingIcon,
  fallback = EMPTY_CELL_FALLBACK,
  muted = false,
  className,
}: CellDateProps) {
  const { language } = useCrudI18n();
  const resolvedLocale = locale ?? resolveIntlLocale(language);
  const parsed = parseDateValue(value);

  if (!parsed) {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 text-sm text-nx-ink-3 tabular-nums",
          className,
        )}
      >
        {fallback}
      </span>
    );
  }

  const formatted = formatDateDisplay(parsed, format, resolvedLocale, timeZone);
  const fullTooltip =
    format === "relative"
      ? formatDateDisplay(parsed, "datetime", resolvedLocale, timeZone)
      : undefined;

  return (
    <time
      dateTime={parsed.toISOString()}
      title={fullTooltip}
      suppressHydrationWarning={format === "relative"}
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap text-sm tabular-nums",
        muted ? "text-nx-ink-3" : "text-nx-ink-2",
        className,
      )}
    >
      {leadingIcon && (
        <span className="shrink-0 text-nx-ink-3" aria-hidden="true">
          {leadingIcon}
        </span>
      )}
      <span>{formatted}</span>
    </time>
  );
}
