"use client";

import { useI18n } from "@core/providers/i18n-provider";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@core/ui/accordion";
import { Settings2 } from "lucide-react";
import type { WebhookFormViewModel } from "../viewmodels/useWebhookFormViewModel";

interface WebhookFormOptionsSectionProps {
  vm: WebhookFormViewModel;
  inline?: boolean;
}

/**
 * Presentation UI component rendering the webhook form options section.
 */
export function WebhookFormOptionsSection({ vm, inline = false }: WebhookFormOptionsSectionProps) {
  const { t } = useI18n();

  const fields = (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="max-retries" className="text-sm font-medium text-nx-ink">
            {t("webhooks.maxRetries")}
          </Label>
          <Input
            id="max-retries"
            type="number"
            min={0}
            max={10}
            value={vm.maxRetries}
            onChange={(e) => vm.setMaxRetries(Number(e.target.value))}
            className="text-sm tabular-nums"
          />
          <p className="text-xs leading-relaxed text-nx-ink-3">{t("webhooks.maxRetriesDesc")}</p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="max-failures" className="text-sm font-medium text-nx-ink">
            {t("webhooks.maxConsecutiveFailures")}
          </Label>
          <Input
            id="max-failures"
            type="number"
            min={1}
            max={100}
            value={vm.maxConsecutiveFailures}
            onChange={(e) => vm.setMaxConsecutiveFailures(Number(e.target.value))}
            className="text-sm tabular-nums"
          />
          <p className="text-xs leading-relaxed text-nx-ink-3">{t("webhooks.maxFailuresDesc")}</p>
        </div>
      </div>

      {/* Verified read-only platform delivery policy */}
      <dl className="grid grid-cols-1 divide-y divide-nx-line rounded-nx-md border border-nx-line bg-nx-raised/50 sm:grid-cols-3 sm:divide-y-0 sm:[&>div:not(:first-child)]:border-s [&>div]:border-nx-line">
        <div className="px-3.5 py-2.5">
          <dt className="text-xs text-nx-ink-3">{t("webhooks.retrySchedule")}</dt>
          <dd className="mt-0.5 font-mono text-xs font-medium text-nx-ink">
            <bdi dir="ltr">{t("webhooks.retryScheduleValue")}</bdi>
          </dd>
        </div>
        <div className="px-3.5 py-2.5">
          <dt className="text-xs text-nx-ink-3">{t("webhooks.deliveryTimeout")}</dt>
          <dd className="mt-0.5 font-mono text-xs font-medium tabular-nums text-nx-ink">
            <bdi dir="ltr">{t("webhooks.deliveryTimeoutValue")}</bdi>
          </dd>
        </div>
        <div className="px-3.5 py-2.5">
          <dt className="text-xs text-nx-ink-3">{t("webhooks.maxPayloadSize")}</dt>
          <dd className="mt-0.5 font-mono text-xs font-medium tabular-nums text-nx-ink">
            <bdi dir="ltr">{t("webhooks.maxPayloadSizeValue")}</bdi>
          </dd>
        </div>
      </dl>
    </div>
  );

  if (inline) return <section className="space-y-4">{fields}</section>;

  return (
    <section className="space-y-4">
      <Accordion type="single" collapsible className="w-full">
        <AccordionItem value="options" className="rounded-nx-lg border border-nx-line px-1">
          <AccordionTrigger className="gap-2.5 px-3 py-3 text-sm hover:no-underline">
            <div className="flex items-center gap-2.5">
              <span className="grid size-8 shrink-0 place-items-center rounded-nx-md border border-nx-line bg-nx-raised text-nx-ink-2">
                <Settings2 className="size-4" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <div className="text-start">
                <p className="text-sm font-semibold text-nx-ink">
                  {t("webhooks.form.optionsSection")}
                </p>
                <p className="text-xs font-normal text-nx-ink-2">
                  {t("webhooks.form.optionsSectionDesc")}
                </p>
              </div>
            </div>
          </AccordionTrigger>
          <AccordionContent className="px-3 pb-4 pt-1">{fields}</AccordionContent>
        </AccordionItem>
      </Accordion>
    </section>
  );
}
