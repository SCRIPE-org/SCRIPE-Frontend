"use client";

import * as React from "react";
import { Share2 } from "lucide-react";
import { Button, type ButtonProps } from "@core/ui/button";
import { useI18n } from "@core/providers/i18n-provider";
import { cn } from "@core/common/utils";

export interface WhatsAppShareButtonProps {
  /** Recipient phone number (digits extracted safely; never renders/opens when empty). */
  phone?: string | null;
  /** Pre-composed share message text. */
  message: string;
  /** Optional custom label; defaults to Core i18n label. */
  label?: string;
  /** Accessible title/tooltip when phone is missing. */
  disabledTooltip?: string;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  className?: string;
  onShare?: (url: string) => void;
}

/**
 * Sanitizes a phone number string to digits only for `wa.me` click-to-chat links.
 */
export function sanitizeWhatsAppPhone(phone?: string | null): string {
  if (!phone) return "";
  return phone.replace(/[^0-9]/g, "");
}

/**
 * Domain-agnostic WhatsApp click-to-chat button enforcing `noopener,noreferrer`.
 */
export function WhatsAppShareButton({
  phone,
  message,
  label,
  disabledTooltip,
  variant = "secondary",
  size = "sm",
  className,
  onShare,
}: WhatsAppShareButtonProps) {
  const { t } = useI18n();
  const cleanPhone = sanitizeWhatsAppPhone(phone);
  const isDisabled = cleanPhone.length === 0;

  const resolvedLabel =
    label ??
    (isDisabled
      ? t("components.qrPass.shareWhatsAppNoPhone", {
          defaultValue: "WhatsApp unavailable (no phone)",
        })
      : t("components.qrPass.shareWhatsApp", { defaultValue: "Share via WhatsApp" }));

  const resolvedTitle = isDisabled
    ? (disabledTooltip ??
      t("components.qrPass.shareWhatsAppNoPhone", {
        defaultValue: "WhatsApp unavailable (no phone)",
      }))
    : resolvedLabel;

  const handleClick = () => {
    if (!cleanPhone) return;
    const waUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
    if (typeof window !== "undefined") {
      window.open(waUrl, "_blank", "noopener,noreferrer");
    }
    onShare?.(waUrl);
  };

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      disabled={isDisabled}
      onClick={handleClick}
      title={resolvedTitle}
      aria-label={resolvedLabel}
      className={cn("gap-2", className)}
    >
      <Share2 className="h-4 w-4" aria-hidden="true" />
      <span>{resolvedLabel}</span>
    </Button>
  );
}
