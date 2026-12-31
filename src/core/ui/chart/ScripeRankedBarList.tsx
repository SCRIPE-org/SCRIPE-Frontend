"use client";

import React from "react";
import Link from "@core/routing/link";
import { cn } from "@core/common/utils";
import { sanitizeHttpUrl } from "@core/common/sanitize";
import { Skeleton } from "@core/ui/skeleton";

export type RankedBarTone = "accent" | "success" | "warning" | "danger" | "info" | "neutral";

export interface RankedBarItem {
  readonly id: string;
  readonly label: React.ReactNode;
  readonly subtitle?: React.ReactNode;
  readonly leading?: React.ReactNode;
  readonly value: number;
  /** Pre-formatted display string (e.g. `"284.5K"`). Falls back to `value.toLocaleString()`. */
  readonly formattedValue?: React.ReactNode;
  /** Optional explicit share percent label (e.g. `"42%"`). */
  readonly shareLabel?: React.ReactNode;
  readonly tone?: RankedBarTone;
  readonly badge?: React.ReactNode;
  /** Validated via `sanitizeHttpUrl` before rendering `<Link>`. */
  readonly href?: string;
  readonly onClick?: () => void;
}

export interface ScripeRankedBarListProps {
  readonly items: readonly RankedBarItem[];
  /** Explicit ceiling for bar ratios; defaults to max item value. */
  readonly maxValue?: number;
  readonly ariaLabel?: string;
  readonly emptyMessage?: React.ReactNode;
  readonly isLoading?: boolean;
  readonly skeletonRows?: number;
  /** Shows subtle 1-based tabular rank numbers before each row (default `false`). */
  readonly showRank?: boolean;
  readonly className?: string;
  readonly testId?: string;
}

const BAR_FILL_TONE: Record<RankedBarTone, string> = {
  accent:
    "bg-[color:color-mix(in_srgb,var(--nx-accent-fill)_82%,var(--nx-accent))] dark:bg-nx-accent-fill",
  success: "bg-nx-success",
  warning: "bg-nx-warning [--nx-warning:#f59e0b] dark:[--nx-warning:#fbbf24]",
  danger: "bg-nx-danger",
  info: "bg-nx-info",
  neutral: "bg-nx-ink-3",
};

/**
 * Semantic horizontal ranked bar leaderboard using crisp DOM typography,
 * `scaleX` RTL-safe proportional bars, validated links, and tabular BiDi numerals.
 * Preferred over Canvas for ranked Top-N lists where row click/focus & screen-reader
 * semantics matter.
 */
export function ScripeRankedBarList({
  items,
  maxValue,
  ariaLabel,
  emptyMessage,
  isLoading = false,
  skeletonRows = 4,
  showRank = false,
  className,
  testId,
}: ScripeRankedBarListProps) {
  if (isLoading) {
    return (
      <div
        data-testid={testId ? `${testId}-loading` : undefined}
        className={cn("space-y-3.5", className)}
      >
        {Array.from({ length: skeletonRows }, (_, idx) => (
          <div key={idx} className="space-y-1.5">
            <div className="flex items-center justify-between gap-3">
              <Skeleton shape="text" className="h-3.5 w-36" />
              <Skeleton shape="text" className="h-3.5 w-14" />
            </div>
            <Skeleton shape="block" className="h-2.5 w-full rounded-full" />
          </div>
        ))}
      </div>
    );
  }

  if (!items || items.length === 0) {
    if (!emptyMessage) return null;
    return (
      <div
        data-testid={testId ? `${testId}-empty` : undefined}
        className={cn("py-6 text-center text-xs text-nx-ink-3", className)}
      >
        {emptyMessage}
      </div>
    );
  }

  const computedMax = items.reduce((max, item) => (item.value > max ? item.value : max), 0);
  const ceiling =
    maxValue !== undefined && Number.isFinite(maxValue) && maxValue > 0
      ? maxValue
      : computedMax > 0
        ? computedMax
        : 1;

  return (
    <ol
      aria-label={ariaLabel}
      data-testid={testId}
      className={cn("m-0 list-none space-y-2.5 p-0", className)}
    >
      {items.map((item, idx) => {
        const safeValue = Number.isFinite(item.value) ? Math.max(0, item.value) : 0;
        const ratio = Math.min(1, safeValue / ceiling);
        const fillClass = BAR_FILL_TONE[item.tone ?? "accent"];
        const safeHref =
          !item.onClick && typeof item.href === "string"
            ? sanitizeHttpUrl(item.href, { allowRelative: true })
            : null;
        const isInteractive = Boolean(item.onClick || safeHref);

        const rowInner = (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2.5">
                {showRank && (
                  <span
                    dir="ltr"
                    className="w-4 shrink-0 text-xs font-medium text-nx-ink-3 tabular-nums"
                  >
                    {idx + 1}
                  </span>
                )}
                {item.leading && <div className="shrink-0">{item.leading}</div>}
                <div className="min-w-0">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span className="truncate text-sm font-medium leading-tight text-nx-ink">
                      {item.label}
                    </span>
                    {item.badge && <span className="shrink-0">{item.badge}</span>}
                  </div>
                  {item.subtitle && (
                    <div className="mt-0.5 truncate text-xs leading-tight text-nx-ink-3">
                      {item.subtitle}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 items-baseline gap-1.5 text-end">
                <bdi dir="ltr" className="text-xs font-medium text-nx-ink tabular-nums">
                  {item.formattedValue ?? safeValue.toLocaleString()}
                </bdi>
                {item.shareLabel && (
                  <bdi dir="ltr" className="text-[11px] font-medium text-nx-ink-3 tabular-nums">
                    {item.shareLabel}
                  </bdi>
                )}
              </div>
            </div>

            <div className="h-2 w-full overflow-hidden rounded-full bg-nx-raised">
              <div
                aria-hidden="true"
                className={cn(
                  "h-full w-full origin-left rounded-full transition-transform duration-nx-standard ease-nx-enter rtl:origin-right motion-reduce:transition-none",
                  fillClass,
                )}
                style={{ transform: `scaleX(${ratio})` }}
              />
            </div>
          </div>
        );

        return (
          <li key={item.id}>
            {safeHref ? (
              <Link
                href={safeHref}
                className="block rounded-nx-md px-2 py-1.5 -mx-2 transition-colors duration-nx-micro ease-nx-enter hover:bg-nx-hover focus-visible:shadow-nx-focus focus-visible:outline-none motion-reduce:transition-none"
              >
                {rowInner}
              </Link>
            ) : isInteractive ? (
              <button
                type="button"
                onClick={item.onClick}
                className="block w-full cursor-pointer rounded-nx-md px-2 py-1.5 -mx-2 text-start transition-colors duration-nx-micro ease-nx-enter hover:bg-nx-hover focus-visible:shadow-nx-focus focus-visible:outline-none motion-reduce:transition-none"
              >
                {rowInner}
              </button>
            ) : (
              <div className="py-0.5">{rowInner}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
