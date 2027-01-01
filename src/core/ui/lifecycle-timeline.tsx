"use client";

import * as React from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@core/common/utils";
import { Badge } from "@core/ui/badge";
import { StatusBadge, type StatusTone } from "@core/ui/status-badge";
import { Skeleton } from "@core/ui/skeleton";

export type TimelineDotTone = "accent" | "success" | "warning" | "danger" | "info" | "neutral";

const DOT_COLOR_CLASSES: Record<TimelineDotTone, string> = {
  accent: "bg-nx-accent",
  success: "bg-nx-success",
  warning: "bg-nx-warning-strong",
  danger: "bg-nx-danger",
  info: "bg-nx-info",
  neutral: "bg-nx-raised border-nx-line-hi",
};

const ICON_NODE_CLASSES: Record<TimelineDotTone, string> = {
  accent:
    "border-[color:color-mix(in_srgb,var(--nx-accent)_40%,transparent)] bg-nx-accent-wash text-nx-accent",
  success: "border-success/30 bg-success/12 text-success",
  warning: "border-warning-strong/30 bg-warning/15 text-nx-warning-strong",
  danger: "border-destructive/30 bg-destructive/12 text-destructive",
  info: "border-info/30 bg-info/12 text-info",
  neutral: "border-nx-line-hi bg-nx-raised text-nx-ink-2",
};

export interface LifecycleTimelineItem {
  id: string;
  badgeLabel: string;
  badgeTone?: StatusTone;
  effectiveDateLabel?: string;
  recordedDateLabel?: string;
  timestampLabel?: string;
  reason?: string | null;
  notes?: string | null;
  previousSummary?: string | null;
  newSummary?: string | null;
  /** Optional Lucide icon rendered inside a bordered circular node on the rail. */
  icon?: LucideIcon;
  /** Semantic tone for the timeline dot/icon marker. */
  dotTone?: TimelineDotTone;
  /** Optional actor display line (e.g. user name or system source). */
  actor?: React.ReactNode;
  /** Optional quiet metadata chips (e.g. changed field names). */
  metaChips?: readonly string[];
  /** Optional click handler turning the entry into an interactive button. */
  onSelect?: () => void;
}

export interface LifecycleTimelineProps {
  items: readonly LifecycleTimelineItem[];
  isLoading?: boolean;
  emptyMessage: string;
  effectivePrefix?: string;
  recordedPrefix?: string;
  previousLabel?: string;
  newLabel?: string;
  /** Optional footer action (e.g. "View all audit events") rendered below the rail. */
  viewAllAction?: { label: string; onClick: () => void };
  /** Tighter vertical rhythm for detail rails and sidebars (default `false`). */
  compact?: boolean;
  /** Visual variant: `"default"` (badge pills + optional icon nodes) or `"editorial"` (1px rail + 8px dot + title/timestamp). */
  variant?: "default" | "editorial";
  className?: string;
}

/**
 * Reusable vertical chronological lifecycle and audit timeline built with
 * RTL-safe logical spacing, optional icon nodes, actor/meta rows, and Nexus tokens.
 */
export function LifecycleTimeline({
  items,
  isLoading = false,
  emptyMessage,
  effectivePrefix,
  recordedPrefix,
  previousLabel = "Previous",
  newLabel = "Updated To",
  viewAllAction,
  compact = false,
  variant = "default",
  className,
}: LifecycleTimelineProps) {
  if (isLoading) {
    return (
      <div className={cn(compact ? "space-y-3 py-2" : "space-y-4 py-4", className)}>
        <Skeleton className={cn("w-full bg-nx-raised", compact ? "h-10" : "h-12")} />
        <Skeleton className={cn("w-full bg-nx-raised", compact ? "h-10" : "h-12")} />
        <Skeleton className={cn("w-full bg-nx-raised", compact ? "h-10" : "h-12")} />
      </div>
    );
  }

  if (!items || items.length === 0) {
    return (
      <div className={cn("py-8 text-center text-sm text-nx-ink-3", className)}>{emptyMessage}</div>
    );
  }

  const isEditorial = variant === "editorial";

  return (
    <div
      data-variant={variant}
      className={cn(
        isEditorial
          ? "ms-1.5 space-y-4 border-s border-[color:color-mix(in_srgb,var(--nx-line)_80%,transparent)] ps-4"
          : cn("ms-3 border-s-2 border-nx-line ps-5", compact ? "space-y-4" : "space-y-6"),
        className,
      )}
    >
      {items.map((item) => {
        const ItemIcon = item.icon;
        const resolvedDotTone: TimelineDotTone =
          item.dotTone ??
          (item.badgeTone === "success" || item.badgeTone === "active"
            ? "success"
            : item.badgeTone === "warning" || item.badgeTone === "pending"
              ? "warning"
              : item.badgeTone === "danger" || item.badgeTone === "error"
                ? "danger"
                : item.badgeTone === "info"
                  ? "info"
                  : item.badgeTone === "accent"
                    ? "accent"
                    : "neutral");
        const timeText = item.timestampLabel ?? item.recordedDateLabel;

        const inner = isEditorial ? (
          <div className="space-y-0.5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="min-w-0 truncate text-xs font-medium leading-snug text-nx-ink">
                {item.badgeLabel}
              </span>
              {timeText && (
                <span className="shrink-0 whitespace-nowrap text-[11px] leading-snug text-nx-ink-3 tabular-nums">
                  {timeText}
                </span>
              )}
            </div>
            {item.reason && (
              <p className="line-clamp-1 text-xs leading-relaxed text-nx-ink-2">{item.reason}</p>
            )}
            {item.actor && (
              <p className="truncate text-[11px] leading-snug text-nx-ink-3">{item.actor}</p>
            )}
          </div>
        ) : (
          <>
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <StatusBadge
                status={item.badgeLabel}
                toneMap={{ [item.badgeLabel]: item.badgeTone ?? "neutral" }}
              />
              {item.effectiveDateLabel && (
                <span className="text-xs font-semibold text-nx-ink-3" dir="ltr">
                  {effectivePrefix ? `${effectivePrefix}: ` : ""}
                  {item.effectiveDateLabel}
                </span>
              )}
              {timeText && (
                <span className="ms-auto text-xs text-nx-ink-3 tabular-nums" dir="ltr">
                  {recordedPrefix && !item.timestampLabel ? `${recordedPrefix}: ` : ""}
                  {timeText}
                </span>
              )}
            </div>

            {item.reason && (
              <p className={cn("mt-1 font-medium text-nx-ink", compact ? "text-xs" : "text-sm")}>
                {item.reason}
              </p>
            )}
            {item.notes && <p className="mt-0.5 text-xs text-nx-ink-2">{item.notes}</p>}

            {item.actor && <p className="mt-1 text-xs text-nx-ink-3">{item.actor}</p>}

            {item.metaChips && item.metaChips.length > 0 && (
              <div className="mt-1.5 flex flex-wrap items-center gap-1">
                {item.metaChips.map((chip) => (
                  <Badge
                    key={chip}
                    variant="secondary"
                    className="px-2 py-0 text-[11px] font-medium"
                  >
                    {chip}
                  </Badge>
                ))}
              </div>
            )}

            {(item.previousSummary || item.newSummary) && (
              <div className="mt-2 grid grid-cols-1 gap-2 rounded border border-nx-line bg-nx-raised p-2.5 text-xs sm:grid-cols-2">
                {item.previousSummary && (
                  <div>
                    <span className="block text-[max(11px,0.75rem)] font-semibold uppercase text-nx-ink-3">
                      {previousLabel}
                    </span>
                    <span className="text-nx-ink-2">{item.previousSummary}</span>
                  </div>
                )}
                {item.newSummary && (
                  <div>
                    <span className="block text-[max(11px,0.75rem)] font-semibold uppercase text-nx-ink-3">
                      {newLabel}
                    </span>
                    <span className="font-medium text-nx-ink">{item.newSummary}</span>
                  </div>
                )}
              </div>
            )}
          </>
        );

        return (
          <div key={item.id} className="relative">
            {isEditorial ? (
              <span
                aria-hidden="true"
                className={cn(
                  "absolute -start-[20.5px] top-1.5 h-2 w-2 rounded-full",
                  DOT_COLOR_CLASSES[resolvedDotTone],
                )}
              />
            ) : ItemIcon ? (
              <span
                aria-hidden="true"
                className={cn(
                  "absolute -start-[33px] top-0 grid h-6 w-6 place-items-center rounded-full border bg-nx-surface",
                  ICON_NODE_CLASSES[resolvedDotTone],
                )}
              >
                <ItemIcon className="h-3 w-3" aria-hidden="true" />
              </span>
            ) : (
              <div
                aria-hidden="true"
                className={cn(
                  "absolute -start-[27px] top-1.5 h-3 w-3 rounded-full border-2 border-nx-surface",
                  DOT_COLOR_CLASSES[resolvedDotTone],
                )}
              />
            )}

            {item.onSelect ? (
              <button
                type="button"
                onClick={item.onSelect}
                className="block w-full cursor-pointer rounded-nx-md p-1.5 -m-1.5 text-start transition-colors duration-nx-micro ease-nx-enter hover:bg-nx-hover focus-visible:shadow-nx-focus focus-visible:outline-none motion-reduce:transition-none"
              >
                {inner}
              </button>
            ) : (
              inner
            )}
          </div>
        );
      })}
      {viewAllAction && (
        <div className="pt-1">
          <button
            type="button"
            onClick={viewAllAction.onClick}
            className="cursor-pointer rounded-nx-sm text-xs font-semibold text-nx-accent hover:underline focus-visible:shadow-nx-focus focus-visible:outline-none"
          >
            {viewAllAction.label}
          </button>
        </div>
      )}
    </div>
  );
}

/** Alias supporting audit-trail semantics on the unified vertical timeline primitive. */
export const AuditTimelineList = LifecycleTimeline;
export type AuditTimelineListProps = LifecycleTimelineProps;
export type AuditTimelineListItem = LifecycleTimelineItem;
