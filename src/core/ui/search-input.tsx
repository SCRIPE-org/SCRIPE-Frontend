"use client";

import * as React from "react";
import { Search, X } from "lucide-react";
import { cn } from "@core/common/utils";
import { useI18n } from "@core/providers/i18n-provider";
import { Input, type InputProps } from "@core/ui/input";
import { LoadingSpinner } from "@core/ui/loading-spinner";

export interface SearchInputProps extends Omit<InputProps, "type" | "value" | "onChange"> {
  value: string;
  onValueChange?: (value: string) => void;
  onChange?: React.ChangeEventHandler<HTMLInputElement>;
  onClear?: () => void;
  /** Displays an inline spinner while a search query is in flight. */
  loading?: boolean;
  /** Accessible label for the clear button (defaults to localized common.clear). */
  clearLabel?: string;
  /** Class applied to the outer relative wrapper. */
  containerClassName?: string;
}

/**
 * RTL-safe search input primitive built on {@link Input} with optional loading
 * indicator and a clear button honoring the 44x44px touch target floor at
 * `<=1180px` viewports and coarse pointers.
 */
export const SearchInput = React.forwardRef<HTMLInputElement, SearchInputProps>(
  (
    {
      value,
      onValueChange,
      onChange,
      onClear,
      loading = false,
      disabled = false,
      readOnly = false,
      placeholder,
      clearLabel,
      className,
      containerClassName,
      "aria-label": ariaLabel,
      ...props
    },
    ref,
  ) => {
    const { t, direction } = useI18n();
    const internalRef = React.useRef<HTMLInputElement | null>(null);
    const didChangeFireDuringClearRef = React.useRef(false);

    const setRefs = React.useCallback(
      (node: HTMLInputElement | null) => {
        internalRef.current = node;
        if (typeof ref === "function") {
          ref(node);
        } else if (ref) {
          ref.current = node;
        }
      },
      [ref],
    );

    const resolvedPlaceholder = placeholder ?? t("common.search", { defaultValue: "Search..." });
    const resolvedClearLabel = clearLabel ?? t("common.clear", { defaultValue: "Clear search" });
    const hasValue = value.length > 0;

    const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
      didChangeFireDuringClearRef.current = true;
      onChange?.(event);
      onValueChange?.(event.target.value);
    };

    const handleClear = () => {
      if (disabled || readOnly) return;
      if (onClear) {
        onClear();
      } else if (internalRef.current) {
        const input = internalRef.current;
        const valueSetter = Object.getOwnPropertyDescriptor(
          HTMLInputElement.prototype,
          "value",
        )?.set;
        didChangeFireDuringClearRef.current = false;
        valueSetter?.call(input, "");
        input.dispatchEvent(new Event("input", { bubbles: true }));
        if (!didChangeFireDuringClearRef.current) {
          onValueChange?.("");
        }
      } else {
        onValueChange?.("");
      }
      internalRef.current?.focus();
    };

    return (
      <div className={cn("relative flex w-full items-center", containerClassName)} dir={direction}>
        <Search
          className="pointer-events-none absolute start-3 h-4 w-4 shrink-0 text-nx-ink-3"
          aria-hidden="true"
        />
        <Input
          ref={setRefs}
          type="search"
          value={value}
          disabled={disabled}
          readOnly={readOnly}
          aria-label={ariaLabel ?? resolvedPlaceholder}
          aria-busy={loading || undefined}
          placeholder={resolvedPlaceholder}
          onChange={handleChange}
          className={cn(
            "ps-9",
            (hasValue || loading) && "pe-10 max-[1180px]:pe-12 [@media(pointer:coarse)]:pe-12",
            "[&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden",
            className,
          )}
          {...props}
        />
        {loading ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute end-3 inline-flex items-center justify-center text-nx-ink-3"
          >
            <LoadingSpinner size="inline" showText={false} />
          </span>
        ) : (
          hasValue &&
          !disabled &&
          !readOnly && (
            <button
              type="button"
              onClick={handleClear}
              aria-label={resolvedClearLabel}
              className={cn(
                "absolute end-1 inline-flex h-7 w-7 items-center justify-center rounded-nx-sm text-nx-ink-3",
                "transition-colors duration-nx-micro ease-nx-enter motion-reduce:transition-none",
                "hover:bg-nx-hover hover:text-nx-ink focus-visible:shadow-nx-focus focus-visible:outline-none",
                "max-[1180px]:min-h-11 max-[1180px]:min-w-11 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11",
              )}
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )
        )}
      </div>
    );
  },
);
SearchInput.displayName = "SearchInput";
