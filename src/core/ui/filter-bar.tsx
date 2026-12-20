"use client";

import * as React from "react";
import { X } from "lucide-react";
import { cn } from "@core/common/utils";
import { useI18n } from "@core/providers/i18n-provider";

export interface FilterBarProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Primary search or leading control slot. */
  search?: React.ReactNode;
  /** Trailing action controls (e.g. view switches, reset button, primary CTA). */
  actions?: React.ReactNode;
  /** Active filter chips rendered beneath the control row when provided. */
  chips?: React.ReactNode;
}

/**
 * Minimal layout-only filter bar container uniting search, filter controls,
 * trailing actions, and active filter chips with logical RTL spacing.
 * Owns zero query or filter state.
 */
export function FilterBar({
  search,
  actions,
  chips,
  children,
  className,
  ...props
}: FilterBarProps) {
  const { direction } = useI18n();

  return (
    <div dir={direction} className={cn("flex min-w-0 flex-col gap-2.5", className)} {...props}>
      <div className="flex flex-wrap items-center gap-2">
        {search && <div className="min-w-[200px] flex-1 sm:max-w-sm">{search}</div>}
        {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
        {actions && <div className="ms-auto flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {chips && <div className="flex flex-wrap items-center gap-1.5">{chips}</div>}
    </div>
  );
}

export interface ActiveFilterChipProps {
  /** Filter field name shown before the value. */
  label: React.ReactNode;
  /** Current active value. */
  value: React.ReactNode;
  /** Optional remove handler; renders a dismiss button when provided. */
  onRemove?: () => void;
  /** Custom accessible label for the remove button. */
  removeLabel?: string;
  className?: string;
}

/**
 * Dismissible chip representing one applied filter in a {@link FilterBar}.
 */
export function ActiveFilterChip({
  label,
  value,
  onRemove,
  removeLabel,
  className,
}: ActiveFilterChipProps) {
  const { t } = useI18n();
  const resolvedRemoveLabel =
    removeLabel ?? t("common.removeFilter", { defaultValue: "Remove filter" });

  return (
    <span
      className={cn(
        "inline-flex max-w-full items-center gap-1.5 rounded-full border border-nx-line bg-nx-raised px-2.5 py-1 text-xs text-nx-ink",
        className,
      )}
    >
      <span className="truncate text-nx-ink-3">{label}:</span>
      <span className="truncate font-medium text-nx-ink">{value}</span>
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={resolvedRemoveLabel}
          className={cn(
            "-me-1 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-nx-ink-3",
            "transition-colors duration-nx-micro ease-nx-enter motion-reduce:transition-none",
            "hover:bg-nx-hover hover:text-nx-ink focus-visible:shadow-nx-focus focus-visible:outline-none",
            "max-[1180px]:min-h-8 max-[1180px]:min-w-8 [@media(pointer:coarse)]:min-h-8 [@media(pointer:coarse)]:min-w-8",
          )}
        >
          <X className="h-3 w-3" aria-hidden="true" />
        </button>
      )}
    </span>
  );
}
