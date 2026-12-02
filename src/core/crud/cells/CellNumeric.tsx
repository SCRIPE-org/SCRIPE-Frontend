"use client";

import React from "react";
import { cn, resolveIntlLocale } from "@core/common/utils";
import { useCrudI18n } from "../hooks/useCrudI18n";
import { EMPTY_CELL_FALLBACK } from "./cellConstants";

/** Formatting presets supported by {@link CellNumeric}. */
export type CellNumericFormat = "number" | "currency" | "percent" | "compact";

/** Semantic color tones for numeric figures. */
export type CellNumericTone = "default" | "muted" | "positive" | "negative";

/** Props for {@link CellNumeric}. */
export interface CellNumericProps {
  /** Raw numeric/string value or nullish */
  value: number | string | null | undefined;
  /**
   * Intl formatting preset (default: `"number"`).
   * When `format === "percent"`, expects a 0..100 percentage value (divided by 100 for Intl).
   */
  format?: CellNumericFormat;
  /** ISO 4217 currency code when `format === "currency"` (e.g. `"SAR"`, `"USD"`, `"EGP"`) */
  currency?: string;
  minimumFractionDigits?: number;
  maximumFractionDigits?: number;
  /** Optional leading ReactNode (unit chip or icon) */
  prefix?: React.ReactNode;
  /** Optional trailing ReactNode (e.g. `"/ mo"`, unit suffix) */
  suffix?: React.ReactNode;
  /** Fallback rendered when value is null/undefined/NaN (default: `"—"`) */
  fallback?: React.ReactNode;
  tone?: CellNumericTone;
  /** Logical alignment inside flex cell (default: `"end"`) */
  align?: "start" | "end";
  /** Stronger weight (`font-semibold text-nx-ink`) */
  emphasize?: boolean;
  /** Explicit locale override; defaults to `resolveIntlLocale(i18n.language)` */
  locale?: string;
  className?: string;
}

const TONE_CLASSES: Record<CellNumericTone, string> = {
  default: "text-nx-ink",
  muted: "text-nx-ink-2",
  positive: "text-success",
  negative: "text-destructive",
};

function parseNumericInput(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }
  const normalized = value.trim().replace(/,/g, "");
  if (!normalized) return null;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

function formatNumericValue(
  num: number,
  locale: string,
  format: CellNumericFormat,
  currency?: string,
  minimumFractionDigits?: number,
  maximumFractionDigits?: number
): string {
  const safeCurrency = currency?.trim().toUpperCase();
  try {
    if (format === "currency") {
      const code = safeCurrency || "USD";
      return new Intl.NumberFormat(locale, {
        style: "currency",
        currency: code,
        minimumFractionDigits,
        maximumFractionDigits,
      }).format(num);
    }
    if (format === "percent") {
      return new Intl.NumberFormat(locale, {
        style: "percent",
        minimumFractionDigits,
        maximumFractionDigits: maximumFractionDigits ?? 2,
      }).format(num / 100);
    }
    if (format === "compact") {
      return new Intl.NumberFormat(locale, {
        notation: "compact",
        ...(safeCurrency ? { style: "currency", currency: safeCurrency } : {}),
        minimumFractionDigits,
        maximumFractionDigits: maximumFractionDigits ?? 1,
      }).format(num);
    }
    return new Intl.NumberFormat(locale, {
      style: "decimal",
      minimumFractionDigits,
      maximumFractionDigits,
    }).format(num);
  } catch {
    const fixed =
      typeof maximumFractionDigits === "number"
        ? num.toFixed(maximumFractionDigits)
        : String(num);
    if (format === "currency" && safeCurrency) {
      return `${safeCurrency} ${fixed}`;
    }
    if (format === "percent") {
      return `${fixed}%`;
    }
    return fixed;
  }
}

/**
 * Renders locale-aware tabular figures with optional currency, compact, or percent formatting.
 */
export function CellNumeric({
  value,
  format = "number",
  currency,
  minimumFractionDigits,
  maximumFractionDigits,
  prefix,
  suffix,
  fallback = EMPTY_CELL_FALLBACK,
  tone = "default",
  align = "end",
  emphasize = false,
  locale,
  className,
}: CellNumericProps) {
  const { language } = useCrudI18n();
  const resolvedLocale = locale ?? resolveIntlLocale(language);
  const parsed = parseNumericInput(value);

  const alignClasses =
    align === "start" ? "justify-start text-start" : "justify-end text-end";

  if (parsed === null) {
    return (
      <span
        className={cn(
          "flex w-full items-baseline gap-1 text-sm text-nx-ink-3 tabular-nums",
          alignClasses,
          className
        )}
      >
        {fallback}
      </span>
    );
  }

  const formatted = formatNumericValue(
    parsed,
    resolvedLocale,
    format,
    currency,
    minimumFractionDigits,
    maximumFractionDigits
  );

  return (
    <span
      className={cn(
        "flex w-full items-baseline gap-1 text-sm tabular-nums",
        alignClasses,
        emphasize ? "font-semibold" : "font-medium",
        TONE_CLASSES[tone],
        className
      )}
    >
      {prefix && <span className="shrink-0 text-nx-ink-3">{prefix}</span>}
      <span dir="ltr" className="tabular-nums">
        {formatted}
      </span>
      {suffix && <span className="shrink-0 text-xs text-nx-ink-3">{suffix}</span>}
    </span>
  );
}
