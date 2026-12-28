"use client";

import * as React from "react";
import { TimezonePicker as CoreTimezonePicker } from "@core/ui/timezone-picker";

/**
 * Custom-fields wrapper delegating IANA timezone selection to the shared
 * {@link CoreTimezonePicker} primitive without offset suffixes.
 */
export interface TimezonePickerProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  "aria-label": string;
  describedBy?: string;
  disabled?: boolean;
  placeholder?: string;
}

/**
 * Searchable IANA timezone picker for CustomFields DateTime controls.
 */
export function TimezonePicker({
  id,
  value,
  onChange,
  "aria-label": ariaLabel,
  describedBy,
  disabled,
  placeholder,
}: TimezonePickerProps): React.ReactElement {
  return (
    <CoreTimezonePicker
      id={id}
      value={value}
      onChange={onChange}
      aria-label={ariaLabel}
      describedBy={describedBy}
      disabled={disabled}
      placeholder={placeholder}
      showOffsets={false}
    />
  );
}
