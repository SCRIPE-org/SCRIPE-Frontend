"use client";

import * as React from "react";
import { StatusBadge, type StatusTone } from "@core/ui/status-badge";
import { Skeleton } from "@core/ui/skeleton";

export interface LifecycleTimelineItem {
  id: string;
  badgeLabel: string;
  badgeTone?: StatusTone;
  effectiveDateLabel?: string;
  recordedDateLabel?: string;
  reason?: string | null;
  notes?: string | null;
  previousSummary?: string | null;
  newSummary?: string | null;
}

export interface LifecycleTimelineProps {
  items: readonly LifecycleTimelineItem[];
  isLoading?: boolean;
  emptyMessage: string;
  effectivePrefix?: string;
  recordedPrefix?: string;
  previousLabel?: string;
  newLabel?: string;
}

/**
 * Reusable vertical chronological lifecycle timeline built with RTL-safe logical spacing and Nexus tokens.
 */
export function LifecycleTimeline({
  items,
  isLoading = false,
  emptyMessage,
  effectivePrefix,
  recordedPrefix,
  previousLabel = "Previous",
  newLabel = "Updated To",
}: LifecycleTimelineProps) {
  if (isLoading) {
    return (
      <div className="space-y-4 py-4">
        <Skeleton className="h-12 w-full bg-nx-raised" />
        <Skeleton className="h-12 w-full bg-nx-raised" />
        <Skeleton className="h-12 w-full bg-nx-raised" />
      </div>
    );
  }

  if (!items || items.length === 0) {
    return <div className="py-8 text-center text-sm text-nx-ink-3">{emptyMessage}</div>;
  }

  return (
    <div className="ms-3 space-y-6 border-s-2 border-nx-line ps-5">
      {items.map((item) => (
        <div key={item.id} className="relative">
          <div className="absolute -start-[27px] top-1.5 h-3 w-3 rounded-full border-2 border-nx-surface bg-primary" />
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
            {item.recordedDateLabel && (
              <span className="ms-auto text-xs text-nx-ink-3" dir="ltr">
                {recordedPrefix ? `${recordedPrefix}: ` : ""}
                {item.recordedDateLabel}
              </span>
            )}
          </div>

          {item.reason && <p className="mt-1 text-sm font-medium text-nx-ink">{item.reason}</p>}
          {item.notes && <p className="mt-0.5 text-xs text-nx-ink-2">{item.notes}</p>}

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
        </div>
      ))}
    </div>
  );
}
