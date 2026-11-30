"use client";

import * as React from "react";
import { Printer } from "lucide-react";
import { Button, type ButtonProps } from "@core/ui/button";
import { useI18n } from "@core/providers/i18n-provider";
import { cn } from "@core/common/utils";

export interface PrintActionButtonProps {
  label?: string;
  onBeforePrint?: () => void;
  onPrint?: () => void;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  disabled?: boolean;
  className?: string;
}

/**
 * Domain-agnostic print trigger button hidden automatically during `@media print`.
 */
export function PrintActionButton({
  label,
  onBeforePrint,
  onPrint,
  variant = "outline",
  size = "sm",
  disabled = false,
  className,
}: PrintActionButtonProps) {
  const { t } = useI18n();
  const resolvedLabel = label ?? t("components.qrPass.print", { defaultValue: "Print" });

  const handleClick = () => {
    onBeforePrint?.();
    if (onPrint) {
      onPrint();
    } else if (typeof window !== "undefined") {
      window.print();
    }
  };

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      disabled={disabled}
      onClick={handleClick}
      aria-label={resolvedLabel}
      className={cn("gap-2 print:hidden", className)}
    >
      <Printer className="h-4 w-4" aria-hidden="true" />
      <span>{resolvedLabel}</span>
    </Button>
  );
}
