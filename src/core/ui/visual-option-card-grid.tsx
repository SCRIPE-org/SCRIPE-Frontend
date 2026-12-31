"use client";

import * as React from "react";
import { Check, type LucideIcon } from "lucide-react";
import { cn } from "@core/common/utils";
import { useI18n } from "@core/providers/i18n-provider";
import { Badge } from "@core/ui/badge";
import { EntityIconTile, type EntityIconTone } from "@core/ui/entity-icon-tile";

export interface VisualOptionCardItem<TValue extends string = string> {
  readonly value: TValue;
  readonly title: React.ReactNode;
  readonly description?: React.ReactNode;
  readonly icon?: LucideIcon;
  readonly iconTone?: EntityIconTone;
  readonly badge?: React.ReactNode;
  readonly meta?: React.ReactNode;
  readonly disabled?: boolean;
}

export interface VisualOptionCardGridProps<TValue extends string = string> {
  readonly options: readonly VisualOptionCardItem<TValue>[];
  readonly value: TValue | readonly TValue[];
  readonly onChange: (nextValue: TValue) => void;
  readonly mode?: "single" | "multiple";
  readonly columns?: 1 | 2 | 3 | 4;
  /** Compact mode renders ~64-72px horizontal-header option cards so wizards fit in one viewport. */
  readonly density?: "default" | "compact";
  /** Icon presentation style: `"tile"` (default tinted box) or `"plain"` (quiet 18px line icon, stroke 1.5). */
  readonly iconAppearance?: "tile" | "plain";
  readonly ariaLabel?: string;
  readonly className?: string;
  readonly testId?: string;
}

const GRID_COLS: Record<NonNullable<VisualOptionCardGridProps["columns"]>, string> = {
  1: "grid-cols-1",
  2: "grid-cols-1 sm:grid-cols-2",
  3: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
  4: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4",
};

/**
 * Accessible selectable option card grid for use-case pickers, scope presets,
 * rate-limit profiles, and environment selectors. Uses Nexus accent-wash active
 * styling (never solid lime fill) and RTL-aware keyboard navigation for single mode.
 */
export function VisualOptionCardGrid<TValue extends string = string>({
  options,
  value,
  onChange,
  mode = "single",
  columns = 3,
  density = "default",
  iconAppearance = "tile",
  ariaLabel,
  className,
  testId,
}: VisualOptionCardGridProps<TValue>) {
  const { direction } = useI18n();
  const isRtl = direction === "rtl";
  const cardRefs = React.useRef<Array<HTMLButtonElement | null>>([]);

  const isSelected = (optValue: TValue) =>
    mode === "multiple" && Array.isArray(value) ? value.includes(optValue) : value === optValue;

  const firstEnabledIdx = options.findIndex((o) => !o.disabled);

  const handleSingleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (mode !== "single" || options.length <= 1) return;
    let delta = 0;
    if (event.key === "ArrowRight") delta = isRtl ? -1 : 1;
    else if (event.key === "ArrowLeft") delta = isRtl ? 1 : -1;
    else if (event.key === "ArrowDown") delta = 1;
    else if (event.key === "ArrowUp") delta = -1;
    else return;

    event.preventDefault();
    for (let step = 1; step <= options.length; step++) {
      const candidate = (index + step * delta + options.length) % options.length;
      if (!options[candidate].disabled) {
        cardRefs.current[candidate]?.focus();
        onChange(options[candidate].value);
        break;
      }
    }
  };

  const isCompact = density === "compact";

  return (
    <div
      role={mode === "single" ? "radiogroup" : "group"}
      aria-label={ariaLabel}
      data-testid={testId}
      data-density={density}
      className={cn("grid", isCompact ? "gap-2.5" : "gap-3", GRID_COLS[columns], className)}
    >
      {options.map((opt, idx) => {
        const selected = isSelected(opt.value);
        const tabIndex =
          mode === "single"
            ? opt.disabled
              ? -1
              : selected || (firstEnabledIdx === idx && !options.some((o) => isSelected(o.value)))
                ? 0
                : -1
            : 0;

        return (
          <button
            key={opt.value}
            ref={(el) => {
              cardRefs.current[idx] = el;
            }}
            type="button"
            role={mode === "single" ? "radio" : "checkbox"}
            aria-checked={selected}
            disabled={opt.disabled}
            tabIndex={tabIndex}
            data-selected={selected ? "true" : "false"}
            onClick={() => {
              if (!opt.disabled) onChange(opt.value);
            }}
            onKeyDown={(e) => handleSingleKeyDown(e, idx)}
            className={cn(
              "group relative flex h-full w-full cursor-pointer flex-col items-start text-start transition-[border-color,background-color,box-shadow] duration-nx-micro ease-nx-enter focus-visible:shadow-nx-focus focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none",
              isCompact ? "gap-1.5 rounded-xl p-2.5" : "gap-2.5 rounded-nx-lg p-3.5",
              "border",
              selected
                ? "border-[color:color-mix(in_srgb,var(--nx-accent-fill)_65%,var(--nx-line))] bg-[color:color-mix(in_srgb,var(--nx-accent-fill)_15%,var(--nx-surface))] dark:border-[color:color-mix(in_srgb,var(--nx-accent-fill)_45%,transparent)] dark:bg-nx-accent-wash"
                : "border-nx-line bg-nx-surface hover:border-nx-line-hi hover:bg-nx-hover",
            )}
          >
            {isCompact ? (
              <>
                <div className="flex w-full items-center justify-between gap-2">
                  {opt.icon &&
                    (iconAppearance === "plain" ? (
                      <opt.icon
                        className={cn(
                          "h-[18px] w-[18px] shrink-0",
                          selected ? "text-[#3f6212] dark:text-nx-accent" : "text-nx-ink-3",
                        )}
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                    ) : (
                      <EntityIconTile
                        icon={opt.icon}
                        tone={selected ? "lime" : (opt.iconTone ?? "neutral")}
                        size="sm"
                        className="h-7 w-7 rounded-lg [&_svg]:h-3.5 [&_svg]:w-3.5"
                      />
                    ))}
                  <span
                    aria-hidden="true"
                    className={cn(
                      "ms-auto grid h-4 w-4 shrink-0 place-items-center rounded-full border transition-colors duration-nx-micro ease-nx-enter motion-reduce:transition-none",
                      selected
                        ? "border-[color:color-mix(in_srgb,var(--nx-accent-fill)_82%,var(--nx-accent))] bg-nx-accent-fill text-nx-on-fill"
                        : "border-nx-line-hi bg-nx-surface",
                    )}
                  >
                    {selected && <Check className="h-2.5 w-2.5 stroke-[2.75]" aria-hidden="true" />}
                  </span>
                </div>
                <div className="min-w-0 w-full space-y-0.5">
                  <div className="text-xs font-semibold leading-snug text-nx-ink">{opt.title}</div>
                  {opt.description && (
                    <p className="line-clamp-2 w-full text-[11px] leading-snug text-nx-ink-3">
                      {opt.description}
                    </p>
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="flex w-full items-start justify-between gap-2">
                  {opt.icon &&
                    (iconAppearance === "plain" ? (
                      <opt.icon
                        className={cn(
                          "h-[18px] w-[18px] shrink-0",
                          selected ? "text-[#3f6212] dark:text-nx-accent" : "text-nx-ink-3",
                        )}
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                    ) : (
                      <EntityIconTile
                        icon={opt.icon}
                        tone={selected ? "lime" : (opt.iconTone ?? "neutral")}
                        size="md"
                      />
                    ))}
                  <div className="ms-auto flex items-center gap-1.5">
                    {opt.badge &&
                      (typeof opt.badge === "string" ? (
                        <Badge variant={selected ? "accent" : "secondary"} className="text-[11px]">
                          {opt.badge}
                        </Badge>
                      ) : (
                        opt.badge
                      ))}
                    <span
                      aria-hidden="true"
                      className={cn(
                        "grid h-5 w-5 shrink-0 place-items-center rounded-full border transition-colors duration-nx-micro ease-nx-enter motion-reduce:transition-none",
                        selected
                          ? "border-nx-accent bg-nx-accent-fill text-nx-on-fill"
                          : "border-nx-line-hi bg-nx-surface",
                      )}
                    >
                      {selected && <Check className="h-3 w-3 stroke-[2.5]" aria-hidden="true" />}
                    </span>
                  </div>
                </div>

                <div className="min-w-0 space-y-1">
                  <div className="text-sm font-semibold leading-snug text-nx-ink">{opt.title}</div>
                  {opt.description && (
                    <p className="text-xs leading-relaxed text-nx-ink-2">{opt.description}</p>
                  )}
                </div>

                {opt.meta && (
                  <div className="mt-auto w-full border-t border-nx-line pt-2 text-[11px] font-medium text-nx-ink-3">
                    {opt.meta}
                  </div>
                )}
              </>
            )}
          </button>
        );
      })}
    </div>
  );
}
