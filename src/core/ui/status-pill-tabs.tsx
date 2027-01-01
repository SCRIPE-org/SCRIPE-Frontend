"use client";

import * as React from "react";
import { cn } from "@core/common/utils";
import { useI18n } from "@core/providers/i18n-provider";
import { Skeleton } from "@core/ui/skeleton";

export type StatusPillTabTone = "neutral" | "accent" | "success" | "warning" | "danger" | "info";

export interface StatusPillTabItem {
  readonly key: string;
  readonly label: React.ReactNode;
  readonly count?: number;
  readonly tone?: StatusPillTabTone;
  readonly disabled?: boolean;
}

export interface StatusPillTabsProps {
  readonly items: readonly StatusPillTabItem[];
  readonly activeKey: string;
  readonly onChange: (key: string) => void;
  readonly ariaLabel?: string;
  /** Shows skeleton pills instead of count badges while counts load (never fabricates `0`). */
  readonly loading?: boolean;
  readonly className?: string;
  readonly testId?: string;
}

const DOT_CLASSES: Record<StatusPillTabTone, string> = {
  neutral: "bg-nx-ink-3",
  accent:
    "bg-[color:color-mix(in_srgb,var(--nx-accent-fill)_82%,var(--nx-accent))] dark:bg-nx-accent-fill",
  success: "bg-emerald-500 dark:bg-emerald-400",
  warning: "bg-amber-500 dark:bg-amber-400",
  danger: "bg-rose-500 dark:bg-rose-400",
  info: "bg-sky-500 dark:bg-sky-400",
};

function findNextEnabledIndex(
  items: readonly StatusPillTabItem[],
  startIndex: number,
  step: 1 | -1,
): number | null {
  for (let offset = 1; offset <= items.length; offset++) {
    const idx = (startIndex + offset * step + items.length) % items.length;
    if (!items[idx].disabled) return idx;
  }
  return null;
}

/**
 * Calm, reusable segmented status pill strip with semantic status dots, live
 * tabular inline counts, solid forest-olive active state in Light (Signal Lime
 * in Dark), and full RTL-aware roving keyboard navigation.
 */
export function StatusPillTabs({
  items,
  activeKey,
  onChange,
  ariaLabel,
  loading = false,
  className,
  testId,
}: StatusPillTabsProps) {
  const { direction } = useI18n();
  const isRtl = direction === "rtl";
  const tabRefs = React.useRef<Array<HTMLButtonElement | null>>([]);

  if (!items || items.length === 0) return null;

  const firstEnabledIdx = items.findIndex((item) => !item.disabled);
  const hasEnabledActive = items.some((item) => item.key === activeKey && !item.disabled);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (items.length <= 1) return;
    let nextIdx: number | null = null;
    if (event.key === "ArrowRight") {
      nextIdx = findNextEnabledIndex(items, index, isRtl ? -1 : 1);
    } else if (event.key === "ArrowLeft") {
      nextIdx = findNextEnabledIndex(items, index, isRtl ? 1 : -1);
    } else if (event.key === "Home") {
      nextIdx = firstEnabledIdx === -1 ? null : firstEnabledIdx;
    } else if (event.key === "End") {
      for (let i = items.length - 1; i >= 0; i--) {
        if (!items[i].disabled) {
          nextIdx = i;
          break;
        }
      }
    }
    if (nextIdx === null) return;
    event.preventDefault();
    const target = items[nextIdx];
    tabRefs.current[nextIdx]?.focus();
    onChange(target.key);
  };

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      data-testid={testId}
      className={cn("flex max-w-full flex-wrap items-center gap-1.5", className)}
    >
      {items.map((item, idx) => {
        const isActive = item.key === activeKey;
        const tabIndex = item.disabled
          ? -1
          : isActive || (!hasEnabledActive && idx === firstEnabledIdx)
            ? 0
            : -1;
        const dotClass = DOT_CLASSES[item.tone ?? "neutral"];

        return (
          <button
            key={item.key}
            ref={(el) => {
              tabRefs.current[idx] = el;
            }}
            type="button"
            role="tab"
            aria-selected={isActive}
            disabled={item.disabled}
            tabIndex={tabIndex}
            data-state={isActive ? "active" : "inactive"}
            onClick={() => {
              if (!item.disabled) onChange(item.key);
            }}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className={cn(
              "inline-flex min-h-8 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 text-xs transition-colors duration-nx-micro ease-nx-enter focus-visible:shadow-nx-focus focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none",
              isActive
                ? "border-[#4c6230] bg-[#4c6230] font-semibold text-nx-ground dark:border-nx-accent-fill dark:bg-nx-accent-fill dark:text-nx-on-fill"
                : "border-transparent bg-transparent font-medium text-nx-ink-2 hover:border-nx-line hover:bg-nx-hover hover:text-nx-ink",
            )}
          >
            {item.tone && (
              <span
                aria-hidden="true"
                className={cn(
                  "h-2 w-2 shrink-0 rounded-full",
                  isActive && item.tone === "neutral"
                    ? "bg-nx-ground/80 dark:bg-nx-on-fill/75"
                    : dotClass,
                )}
              />
            )}
            <span>{item.label}</span>
            {loading ? (
              <Skeleton shape="text" className="h-3.5 w-5 rounded-full" />
            ) : (
              item.count !== undefined && (
                <bdi
                  dir="ltr"
                  className={cn(
                    "text-xs font-medium leading-none tabular-nums",
                    isActive ? "text-nx-ground/85 dark:text-nx-on-fill/80" : "text-nx-ink-3",
                  )}
                >
                  ({item.count.toLocaleString()})
                </bdi>
              )
            )}
          </button>
        );
      })}
    </div>
  );
}
