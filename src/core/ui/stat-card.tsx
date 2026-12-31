"use client";

/**
 * StatCard — the single KPI surface
 *
 * This pattern was re-implemented at least ten times across billing,
 * compliance, entitlements and analytics, each with an incompatible prop shape
 * (variant/suffix/tooltip, onClick/subtitle, colour...). The union of those
 * shapes lives here so a page never has to draw a number again.
 *
 * Wave K: the FIGURE is the hero. It was set at text-2xl beside a tinted icon
 * tile that outweighed it, and the delta printed `Math.abs(value)%` — no sign
 * at all, so direction was carried by an arrow glyph and a colour and nothing
 * else. The number now leads the card at text-3xl with the tone tile demoted to
 * the inline end, and the delta is a bordered chip with an explicit sign, so it
 * survives both colour-blindness and a greyscale print.
 *
 * Status tone maps to the semantic tokens, never to a fixed palette shade, so
 * a card reads correctly in both themes and under any tenant palette.
 */

import * as React from "react";
import Link from "@core/routing/link";
import { cn } from "@core/common/utils";
import { sanitizeHttpUrl } from "@core/common/sanitize";
import { Card, CardContent } from "@core/ui/card";
import { LoadingRegion } from "@core/ui/loading-region";
import { Progress, type ProgressVariant } from "@core/ui/progress";
import { Skeleton } from "@core/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@core/ui/tooltip";
import { ArrowDownRight, ArrowUpRight, Info, Minus, type LucideIcon } from "lucide-react";

/** Semantic tone of the figure — drives icon tint and trend colour. */
export type StatTone = "neutral" | "success" | "warning" | "danger" | "info";

// Hairline + wash + ink, one measured triple per tone. Neutral is a plain
// surface step so an untinted card carries no colour at all.
const TONE_ICON: Record<StatTone, string> = {
  neutral: "border-nx-line bg-nx-raised text-nx-ink-2",
  success: "border-success/30 bg-success/10 text-success",
  warning: "border-warning-strong/30 bg-warning/15 text-nx-warning-strong",
  danger: "border-destructive/30 bg-destructive/10 text-destructive",
  info: "border-info/30 bg-info/10 text-info",
};

const TONE_CARD: Record<StatTone, string> = {
  neutral: "",
  success: "border-success/30 hover:border-success/50",
  warning: "border-warning-strong/30 hover:border-warning-strong/50",
  danger: "border-destructive/30 hover:border-destructive/50",
  info: "border-info/30 hover:border-info/50",
};

export interface StatCardProps {
  /** Short label above the figure. */
  label: string;
  /** The figure itself. Numbers are localised by the caller. */
  value: React.ReactNode;
  /** Optional unit rendered immediately after the value. */
  suffix?: string;
  /** Supporting line under the figure. */
  subtitle?: string;
  icon?: LucideIcon;
  tone?: StatTone;
  /** Period-over-period change; sign decides the arrow and colour. */
  trend?: { value: number; label?: string };
  /** Flips trend colouring for figures where a fall is good news (churn,
      errors, cost) — the arrow still follows the sign, only the tone flips. */
  invertTrend?: boolean;
  /** Renders an info affordance carrying this explanation. */
  tooltip?: string;
  /** Makes the whole card activatable. */
  onClick?: () => void;
  /** Optional navigation URL (validated against unsafe schemes via sanitizeHttpUrl). */
  href?: string;
  /** Highlights this card as the primary hero KPI using a flat-matte accent wash. */
  featured?: boolean;
  /** Marks this interactive KPI card as currently active/selected. */
  active?: boolean;
  /** Optional inline sparkline slot (e.g. `<ScripeSparkline />`). */
  sparkline?: React.ReactNode;
  /** Optional hairline progress/share meter beneath the figure. */
  progress?: {
    value: number;
    max?: number;
    variant?: ProgressVariant;
    label?: string;
    showPercent?: boolean;
  };
  /** Optional footer action link/button (e.g. quick filter or drill-down). */
  action?: {
    label: string;
    onClick?: () => void;
    href?: string;
    icon?: React.ReactNode;
  };
  /** Slightly tighter internal rhythm for dense 5-column KPI strips. */
  compact?: boolean;
  isLoading?: boolean;
  className?: string;
}

export interface StatGridItem extends StatCardProps {
  id?: string;
}

export interface StatGridProps {
  items: StatGridItem[];
  columns?: 2 | 3 | 4 | 5;
  loading?: boolean;
  className?: string;
}

const GRID_COLUMNS: Record<NonNullable<StatGridProps["columns"]>, string> = {
  2: "grid-cols-1 sm:grid-cols-2",
  3: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
  4: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4",
  5: "grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5",
};

/**
 * Responsive flat-matte grid of uniform-height StatCard items.
 */
export function StatGrid({ items, columns = 4, loading = false, className }: StatGridProps) {
  if (!items || items.length === 0) {
    return null;
  }

  return (
    <div className={cn("grid items-stretch gap-3.5", GRID_COLUMNS[columns], className)}>
      {items.map((item, index) => {
        const { id, className: itemClassName, isLoading: itemLoading, ...cardProps } = item;
        return (
          <StatCard
            key={id ?? `${item.label}-${index}`}
            {...cardProps}
            isLoading={itemLoading ?? loading}
            className={cn("h-full", itemClassName)}
          />
        );
      })}
    </div>
  );
}

/**
 * Presentation UI component rendering a single key figure.
 */
export function StatCard({
  label,
  value,
  suffix,
  subtitle,
  icon: Icon,
  tone = "neutral",
  trend,
  invertTrend = false,
  tooltip,
  onClick,
  href,
  featured = false,
  active = false,
  sparkline,
  progress,
  action,
  compact = false,
  isLoading = false,
  className,
}: StatCardProps) {
  if (isLoading) {
    return (
      <LoadingRegion loading={true} label={label} className={className}>
        <Card aria-hidden="true" className="h-full border-nx-line bg-nx-surface">
          <CardContent className={cn("flex flex-col gap-3", compact ? "p-3.5" : "p-4")}>
            <div className="flex items-start gap-4">
              <div className="min-w-0 flex-1 space-y-2.5">
                <Skeleton shape="text" className="h-3 w-24" />
                <Skeleton shape="title" className="h-7 w-20" />
              </div>
              <Skeleton shape="block" className="h-10 w-10 shrink-0 rounded-nx-md" />
            </div>
            {sparkline !== undefined && (
              <Skeleton shape="block" className="h-9 w-full rounded-nx-sm" />
            )}
            {progress !== undefined && (
              <Skeleton shape="block" className="h-1.5 w-full rounded-full" />
            )}
          </CardContent>
        </Card>
      </LoadingRegion>
    );
  }

  const safeHref =
    !onClick && typeof href === "string" ? sanitizeHttpUrl(href, { allowRelative: true }) : null;
  const safeActionHref =
    action && !action.onClick && typeof action.href === "string"
      ? sanitizeHttpUrl(action.href, { allowRelative: true })
      : null;
  const isButtonInteractive = typeof onClick === "function";
  const isInteractive = isButtonInteractive || safeHref !== null;

  const progressMax =
    progress && Number.isFinite(progress.max) && (progress.max ?? 0) > 0 ? progress.max! : 100;
  const progressValue = progress
    ? Math.min(progressMax, Math.max(0, Number.isFinite(progress.value) ? progress.value : 0))
    : 0;
  const progressPct = progress ? Math.round((progressValue / progressMax) * 100) : 0;

  // Sign drives the glyph, invertTrend drives the tone, and a flat period is
  // neither good nor bad — it reads neutral instead of borrowing "success"
  // green from the zero-is-good rule.
  const direction = trend ? Math.sign(trend.value) : 0;
  const TrendIcon = direction > 0 ? ArrowUpRight : direction < 0 ? ArrowDownRight : Minus;
  const trendIsGood = trend ? (invertTrend ? trend.value <= 0 : trend.value >= 0) : false;
  const trendClass =
    direction === 0
      ? "border-nx-line bg-nx-raised text-nx-ink-2"
      : trendIsGood
        ? "border-success/30 bg-success/10 text-success"
        : "border-destructive/30 bg-destructive/10 text-destructive";
  const trendSign = direction > 0 ? "+" : direction < 0 ? "−" : "";

  const body = (
    <CardContent
      className={cn(
        "flex h-full flex-col gap-3",
        compact ? "p-3.5" : "p-4",
        isInteractive && "pointer-events-none relative z-10",
      )}
    >
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1">
            <p className="min-w-0 truncate text-xs font-medium text-nx-ink-2">{label}</p>
            {tooltip && (
              <Tooltip>
                <TooltipTrigger asChild>
                  {/* Native button sibling to the card's primary stretched trigger
                      so keyboard/AT navigation never hits nested interactive nodes. */}
                  <button
                    type="button"
                    aria-label={tooltip}
                    onClick={(event) => event.stopPropagation()}
                    className="pointer-events-auto relative z-20 -my-2 -me-1 inline-grid h-8 w-8 shrink-0 place-items-center rounded-nx-sm text-nx-ink-3 transition-colors duration-nx-micro ease-nx-enter hover:text-nx-ink-2 focus-visible:shadow-nx-focus focus-visible:outline-none motion-reduce:transition-none"
                  >
                    <Info className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </TooltipTrigger>
                <TooltipContent className="max-w-[260px]">{tooltip}</TooltipContent>
              </Tooltip>
            )}
          </div>

          <p className="mt-1.5 flex items-baseline gap-1.5 text-3xl font-semibold tabular-nums leading-tight ltr:tracking-tight text-nx-ink">
            <span className="truncate py-0.5">{value}</span>
            {suffix && (
              <span className="shrink-0 text-base font-medium text-nx-ink-3">{suffix}</span>
            )}
          </p>

          {(subtitle || trend) && (
            <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-nx-ink-2">
              {trend && (
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-nx-sm border px-1.5 py-0.5 font-semibold tabular-nums leading-none",
                    trendClass,
                  )}
                >
                  <TrendIcon className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <bdi dir="ltr">
                    {trendSign}
                    {Math.abs(trend.value)}%
                  </bdi>
                  {trend.label ? <span>{trend.label}</span> : null}
                </span>
              )}
              {subtitle && <span className="min-w-0 truncate text-nx-ink-3">{subtitle}</span>}
            </div>
          )}
        </div>

        {Icon && (
          // Demoted to a quiet marker at the inline end: it labels the figure,
          // it does not compete with it.
          <div
            className={cn(
              "grid shrink-0 place-items-center rounded-nx-md border",
              compact ? "h-8 w-8" : "h-10 w-10",
              TONE_ICON[tone],
            )}
            aria-hidden="true"
          >
            <Icon className="h-4 w-4" />
          </div>
        )}
      </div>

      {sparkline && (
        <div
          className={cn("mt-auto min-w-0", isInteractive && "pointer-events-auto relative z-20")}
        >
          {sparkline}
        </div>
      )}

      {progress && (
        <div className={cn("space-y-1.5", !sparkline && "mt-auto")}>
          {(progress.label || progress.showPercent) && (
            <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-nx-ink-3">
              <span className="truncate">{progress.label}</span>
              {progress.showPercent && (
                <bdi dir="ltr" className="shrink-0 text-nx-ink-2 tabular-nums">
                  {progressPct}%
                </bdi>
              )}
            </div>
          )}
          <Progress
            value={progressValue}
            max={progressMax}
            variant={progress.variant ?? "default"}
            aria-label={progress.label ?? `${label} ${progressPct}%`}
            className="h-1.5"
          />
        </div>
      )}

      {action && (action.onClick || safeActionHref) && (
        <div className={cn("border-t border-nx-line pt-2", !sparkline && !progress && "mt-auto")}>
          {action.onClick ? (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                action.onClick?.();
              }}
              className="pointer-events-auto relative z-20 inline-flex cursor-pointer items-center gap-1 rounded-nx-sm text-xs font-medium text-nx-accent transition-colors duration-nx-micro ease-nx-enter hover:underline focus-visible:shadow-nx-focus focus-visible:outline-none motion-reduce:transition-none"
            >
              <span>{action.label}</span>
              {action.icon}
            </button>
          ) : (
            <Link
              href={safeActionHref!}
              onClick={(event) => event.stopPropagation()}
              className="pointer-events-auto relative z-20 inline-flex items-center gap-1 rounded-nx-sm text-xs font-medium text-nx-accent transition-colors duration-nx-micro ease-nx-enter hover:underline focus-visible:shadow-nx-focus focus-visible:outline-none motion-reduce:transition-none"
            >
              <span>{action.label}</span>
              {action.icon}
            </Link>
          )}
        </div>
      )}
    </CardContent>
  );

  const surfaceTreatment = cn(
    TONE_CARD[tone],
    featured &&
      "border-[color:color-mix(in_srgb,var(--nx-accent)_35%,transparent)] bg-nx-accent-wash",
    active && "border-nx-accent bg-nx-accent-wash",
  );

  if (!isInteractive) {
    return <Card className={cn(surfaceTreatment, className)}>{body}</Card>;
  }

  return (
    <Card className={cn("relative focus-within:border-nx-line-hi", surfaceTreatment, className)}>
      {isButtonInteractive ? (
        <button
          type="button"
          onClick={onClick}
          aria-label={label}
          aria-pressed={active || undefined}
          className="absolute inset-0 z-0 cursor-pointer rounded-nx-lg focus-visible:shadow-nx-focus focus-visible:outline-none active:shadow-[inset_0_0_0_1px_var(--nx-accent)] transition-[box-shadow] duration-nx-micro ease-nx-enter motion-reduce:transition-none"
        />
      ) : (
        <Link
          href={safeHref!}
          aria-label={label}
          className="absolute inset-0 z-0 cursor-pointer rounded-nx-lg focus-visible:shadow-nx-focus focus-visible:outline-none active:shadow-[inset_0_0_0_1px_var(--nx-accent)] transition-[box-shadow] duration-nx-micro ease-nx-enter motion-reduce:transition-none"
        />
      )}
      {body}
    </Card>
  );
}
