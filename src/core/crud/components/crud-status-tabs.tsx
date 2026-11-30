"use client";

import * as React from "react";
import { cn } from "@core/common/utils";
import { Badge } from "@core/ui/badge";
import { useCrudI18n } from "../hooks/useCrudI18n";

export type CrudStatusTabTone = "neutral" | "success" | "warning" | "danger" | "info";

export interface CrudStatusTabItem {
  key: string;
  label: string;
  count?: number;
  tone?: CrudStatusTabTone;
}

export interface CrudStatusTabsProps {
  tabs: CrudStatusTabItem[];
  activeKey: string;
  onChange: (key: string) => void;
  className?: string;
}

const TONE_DOT: Record<CrudStatusTabTone, string> = {
  neutral: "bg-nx-ink-3",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-destructive",
  info: "bg-info",
};

const TONE_BADGE: Record<CrudStatusTabTone, "neutral" | "success" | "warning" | "danger" | "info"> = {
  neutral: "neutral",
  success: "success",
  warning: "warning",
  danger: "danger",
  info: "info",
};

/**
 * Counted status filter bar for CRUD workspaces.
 * Uses flat-matte Nexus tokens with WCAG AA contrast across Dark and Light themes.
 */
export function CrudStatusTabs({ tabs, activeKey, onChange, className }: CrudStatusTabsProps) {
  const { direction } = useCrudI18n();
  const tabRefs = React.useRef<Array<HTMLButtonElement | null>>([]);

  if (!tabs || tabs.length === 0) {
    return null;
  }

  const isRtl = direction === "rtl";

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (tabs.length <= 1) return;
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") {
      nextIndex = isRtl
        ? (index - 1 + tabs.length) % tabs.length
        : (index + 1) % tabs.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = isRtl
        ? (index + 1) % tabs.length
        : (index - 1 + tabs.length) % tabs.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = tabs.length - 1;
    }
    if (nextIndex !== null) {
      event.preventDefault();
      const target = tabs[nextIndex];
      if (target) {
        onChange(target.key);
        tabRefs.current[nextIndex]?.focus();
      }
    }
  };

  return (
    <div
      role="tablist"
      dir={direction}
      className={cn("flex flex-wrap items-center gap-2", className)}
    >
      {tabs.map((tab, index) => {
        const isActive = tab.key === activeKey;
        const tone = tab.tone ?? "neutral";
        return (
          <button
            key={tab.key}
            ref={(el) => {
              tabRefs.current[index] = el;
            }}
            type="button"
            role="tab"
            aria-selected={isActive}
            tabIndex={isActive ? 0 : -1}
            onClick={() => onChange(tab.key)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={cn(
              "inline-flex min-h-9 items-center gap-2 rounded-nx-control border px-3 py-1.5 text-xs font-semibold tabular-nums transition-colors duration-nx-micro ease-nx-enter focus-visible:outline-none focus-visible:shadow-nx-focus motion-reduce:transition-none",
              isActive
                ? "border-nx-accent-fill bg-nx-accent-fill text-nx-on-fill"
                : "border-nx-line bg-nx-surface text-nx-ink-2 hover:border-nx-line-hi hover:bg-nx-hover hover:text-nx-ink"
            )}
          >
            {tab.tone && !isActive && (
              <span
                aria-hidden="true"
                className={cn("h-2 w-2 shrink-0 rounded-full", TONE_DOT[tone])}
              />
            )}
            <span className="truncate">{tab.label}</span>
            {typeof tab.count === "number" && Number.isFinite(tab.count) && (
              <Badge
                variant={isActive ? "neutral" : TONE_BADGE[tone]}
                className={cn(
                  "rounded-full px-1.5 py-0 text-[11px] leading-tight tabular-nums",
                  isActive && "border-black/20 bg-black/10 text-nx-on-fill"
                )}
              >
                {tab.count.toLocaleString()}
              </Badge>
            )}
          </button>
        );
      })}
    </div>
  );
}
