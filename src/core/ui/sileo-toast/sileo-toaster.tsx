"use client";

import * as React from "react";
import { Toaster as SileoBaseToaster } from "sileo";
import { cn } from "@core/common/utils";
import { useI18n } from "@core/providers/i18n-provider";
import {
  LOCKED_DARK_SILEO_STYLES,
  LOCKED_LIGHT_SILEO_STYLES,
  NEXUS_SILEO_STYLES,
  resolveRtlPosition,
  setActiveToasterOptions,
} from "./sileo-config";
import type { SileoAnyPosition, SileoToasterProps } from "./types";

export { resolveRtlPosition } from "./sileo-config";

/**
 * SileoToaster — The premier physics-based toast viewport for SCRIPE.
 *
 * Automatically binds to:
 * - Nexus Theme System: live CSS variable surface fills (`var(--nx-surface)`) and High Contrast parity
 * - I18n: canonical RTL-aware placement locked to top-right (LTR) / top-left (RTL) unless `position` prop is explicitly passed
 * - Explicit Theme Lock: contrast-matched surfaces when `theme="light"` or `theme="dark"` is forced
 */
export function SileoToaster({
  position: propPosition,
  offset = { top: 20, right: 20, left: 20, bottom: 20 },
  options,
  theme: themeProp,
  rtlAutoMirror = true,
  children,
}: SileoToasterProps) {
  const { direction } = useI18n();

  const effectivePosition: SileoAnyPosition = propPosition ?? "top-right";
  const activePosition = resolveRtlPosition(effectivePosition, direction, rtlAutoMirror);
  const defaultFill =
    themeProp === "dark" ? "#0a0a0a" : themeProp === "light" ? "#ffffff" : "var(--nx-surface)";

  type BaseToasterOptions = NonNullable<React.ComponentProps<typeof SileoBaseToaster>["options"]>;

  const {
    id: _id,
    position: rawOptionPosition,
    button: rawOptionButton,
    styles: rawOptionStyles,
    ...restOptions
  } = options ?? {};

  const resolvedFill = options?.fill ?? defaultFill;
  const lockedStyles =
    options?.fill !== undefined
      ? undefined
      : themeProp === "dark"
        ? LOCKED_DARK_SILEO_STYLES
        : themeProp === "light"
          ? LOCKED_LIGHT_SILEO_STYLES
          : undefined;

  const inheritedTitleStyle =
    lockedStyles?.title || rawOptionStyles?.title
      ? cn(lockedStyles?.title, rawOptionStyles?.title)
      : undefined;
  const inheritedDescriptionStyle =
    lockedStyles?.description || rawOptionStyles?.description
      ? cn(lockedStyles?.description, rawOptionStyles?.description)
      : undefined;
  const inheritedButtonStyle =
    rawOptionButton?.className || lockedStyles?.button || rawOptionStyles?.button
      ? cn(lockedStyles?.button, rawOptionStyles?.button, rawOptionButton?.className)
      : undefined;
  const inheritedBadgeStyle =
    lockedStyles?.badge || rawOptionStyles?.badge
      ? cn(lockedStyles?.badge, rawOptionStyles?.badge)
      : undefined;

  const mergedStyles = {
    title: cn(NEXUS_SILEO_STYLES.title, inheritedTitleStyle),
    description: cn(NEXUS_SILEO_STYLES.description, inheritedDescriptionStyle),
    button: cn(NEXUS_SILEO_STYLES.button, inheritedButtonStyle),
    badge: cn(NEXUS_SILEO_STYLES.badge, inheritedBadgeStyle),
  };

  React.useEffect(() => {
    setActiveToasterOptions({
      fill: resolvedFill,
      styles: {
        ...(inheritedTitleStyle ? { title: inheritedTitleStyle } : {}),
        ...(inheritedDescriptionStyle ? { description: inheritedDescriptionStyle } : {}),
        ...(inheritedButtonStyle ? { button: inheritedButtonStyle } : {}),
        ...(inheritedBadgeStyle ? { badge: inheritedBadgeStyle } : {}),
      },
    });
    return () => {
      setActiveToasterOptions(undefined);
    };
  }, [
    resolvedFill,
    inheritedTitleStyle,
    inheritedDescriptionStyle,
    inheritedButtonStyle,
    inheritedBadgeStyle,
  ]);

  const normalizedOptionPosition = rawOptionPosition
    ? resolveRtlPosition(rawOptionPosition, direction, rtlAutoMirror)
    : undefined;

  const normalizedOptionButton = rawOptionButton
    ? {
        title: rawOptionButton.title || rawOptionButton.label || "",
        onClick: rawOptionButton.onClick,
      }
    : undefined;

  const mergedOptions: BaseToasterOptions = {
    fill: resolvedFill,
    roundness: options?.roundness ?? 16,
    autopilot: options?.autopilot ?? true,
    ...restOptions,
    styles: mergedStyles,
    ...(normalizedOptionPosition ? { position: normalizedOptionPosition } : {}),
    ...(normalizedOptionButton ? { button: normalizedOptionButton } : {}),
  };

  return (
    <SileoBaseToaster
      key={activePosition}
      position={activePosition}
      offset={offset}
      options={mergedOptions}
    >
      {children}
    </SileoBaseToaster>
  );
}
