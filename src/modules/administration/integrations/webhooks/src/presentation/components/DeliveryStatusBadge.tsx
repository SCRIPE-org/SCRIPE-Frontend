/**
 * DeliveryStatusBadge
 *
 * Enhanced badge for delivery lifecycle status:
 * Pending -> Delivered -> Retrying -> DeadLettered
 */
"use client";

import type { ElementType } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { Badge } from "@core/ui/badge";
import { cn } from "@core/common/utils";
import { AlertOctagon, CheckCircle2, Clock, RefreshCw, XCircle } from "lucide-react";
import type { DeliveryStatus } from "../../domain/entities/Webhook";

interface DeliveryStatusBadgeProps {
  status: DeliveryStatus;
  className?: string;
}

const STATUS_CONFIG: Record<
  DeliveryStatus,
  {
    labelKey: string;
    icon: ElementType;
    className: string;
  }
> = {
  Pending: {
    labelKey: "webhooks.deliveryStatus.pending",
    icon: Clock,
    className: "border-nx-line bg-nx-raised text-nx-ink-2",
  },
  Delivered: {
    labelKey: "webhooks.deliveryStatus.delivered",
    icon: CheckCircle2,
    className: "border-success/30 bg-success/10 text-success",
  },
  Retrying: {
    labelKey: "webhooks.deliveryStatus.retrying",
    icon: RefreshCw,
    className: "border-warning/30 bg-warning/10 text-warning",
  },
  DeadLettered: {
    labelKey: "webhooks.deliveryStatus.deadLettered",
    icon: AlertOctagon,
    className: "border-destructive/30 bg-destructive/10 text-destructive",
  },
  Failed: {
    labelKey: "webhooks.status.failed",
    icon: XCircle,
    className: "border-destructive/30 bg-destructive/10 text-destructive",
  },
};

/**
 * Presentation UI component rendering the delivery status badge.
 */
export function DeliveryStatusBadge({ status, className }: DeliveryStatusBadgeProps) {
  const { t } = useI18n();
  const config = STATUS_CONFIG[status] ?? STATUS_CONFIG.Pending;
  const Icon = config.icon;

  return (
    <Badge
      variant="outline"
      className={cn("gap-1 py-0.5 text-xs leading-normal", config.className, className)}
    >
      <Icon className="size-3" strokeWidth={1.75} aria-hidden="true" />
      {t(config.labelKey)}
    </Badge>
  );
}
