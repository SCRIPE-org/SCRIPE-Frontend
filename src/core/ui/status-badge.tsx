"use client";

import * as React from "react";
import { Badge, type BadgeProps } from "@core/ui/badge";

export type StatusTone =
  | "neutral"
  | "secondary"
  | "accent"
  | "success"
  | "warning"
  | "danger"
  | "error"
  | "info"
  | "pending"
  | "active"
  | "inactive"
  | "outline";

const TONE_TO_VARIANT: Record<StatusTone, BadgeProps["variant"]> = {
  neutral: "neutral",
  secondary: "secondary",
  accent: "accent",
  success: "success",
  warning: "warning",
  danger: "danger",
  error: "error",
  info: "info",
  pending: "pending",
  active: "active",
  inactive: "inactive",
  outline: "outline",
};

export interface StatusBadgeProps {
  status: string;
  label?: React.ReactNode;
  toneMap?: Record<string, StatusTone>;
  fallbackTone?: StatusTone;
  className?: string;
}

/**
 * Token-driven status badge mapping domain state keys onto Nexus semantic variants.
 */
export function StatusBadge({
  status,
  label,
  toneMap,
  fallbackTone = "neutral",
  className,
}: StatusBadgeProps) {
  const tone = toneMap?.[status] ?? fallbackTone;
  const variant = TONE_TO_VARIANT[tone] ?? "neutral";
  return (
    <Badge variant={variant} className={className}>
      {label ?? status}
    </Badge>
  );
}
