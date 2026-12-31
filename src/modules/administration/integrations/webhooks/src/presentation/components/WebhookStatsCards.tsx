/**
 * WebhookStatsCards
 *
 * Flat-matte Nexus KPI cards showing Total / Successful / Failed deliveries + Success Rate.
 */
"use client";

import { useI18n } from "@core/providers/i18n-provider";
import { cn, resolveIntlLocale } from "@core/common/utils";
import type { WebhookSubscription } from "../../domain/entities/Webhook";
import { CheckCircle2, Send, TrendingUp, XCircle } from "lucide-react";

interface WebhookStatsCardsProps {
  webhook: WebhookSubscription;
}

/**
 * Presentation UI component rendering the flat-matte webhook delivery stats strip.
 */
export function WebhookStatsCards({ webhook }: WebhookStatsCardsProps) {
  const { t, language } = useI18n();
  const numbers = new Intl.NumberFormat(resolveIntlLocale(language));

  const rateClass =
    webhook.totalDeliveries === 0
      ? "text-nx-ink"
      : webhook.successRate >= 95
        ? "text-success"
        : webhook.successRate >= 80
          ? "text-warning"
          : "text-destructive";

  const stats = [
    {
      label: t("webhooks.stats.total"),
      value: numbers.format(webhook.totalDeliveries),
      icon: Send,
      valueClass: "text-nx-ink",
      isRate: false,
    },
    {
      label: t("webhooks.stats.successful"),
      value: numbers.format(webhook.successfulDeliveries),
      icon: CheckCircle2,
      valueClass: "text-nx-ink",
      isRate: false,
    },
    {
      label: t("webhooks.stats.failed"),
      value: numbers.format(webhook.failedDeliveries),
      icon: XCircle,
      valueClass: webhook.failedDeliveries > 0 ? "text-destructive" : "text-nx-ink",
      isRate: false,
    },
    {
      label: t("webhooks.stats.successRate"),
      value: webhook.totalDeliveries > 0 ? `${webhook.successRate.toFixed(1)}%` : "—",
      icon: TrendingUp,
      valueClass: rateClass,
      isRate: webhook.totalDeliveries > 0,
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {stats.map((stat) => {
        const Icon = stat.icon;
        return (
          <div
            key={stat.label}
            className="flex flex-col justify-between gap-3 rounded-nx-lg border border-nx-line bg-nx-surface p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-xs font-medium text-nx-ink-2">{stat.label}</span>
              <Icon
                className="size-4 shrink-0 text-nx-ink-3"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </div>
            <p
              className={cn(
                "py-0.5 text-2xl font-semibold leading-tight tabular-nums",
                stat.valueClass,
              )}
            >
              {stat.isRate ? <bdi dir="ltr">{stat.value}</bdi> : stat.value}
            </p>
          </div>
        );
      })}
    </div>
  );
}
