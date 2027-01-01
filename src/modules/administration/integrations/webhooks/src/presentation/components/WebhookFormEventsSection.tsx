"use client";

import { useId } from "react";
import { webhookEventCategoryLabel, webhookEventLabel } from "../webhookEventLabel";
import { useI18n } from "@core/providers/i18n-provider";
import { Input } from "@core/ui/input";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Checkbox } from "@core/ui/checkbox";
import { Skeleton } from "@core/ui/skeleton";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@core/ui/accordion";
import { Zap, Search, AlertCircle } from "lucide-react";
import type { WebhookFormViewModel } from "../viewmodels/useWebhookFormViewModel";

interface WebhookFormEventsSectionProps {
  vm: WebhookFormViewModel;
  hideHeader?: boolean;
}

/**
 * Presentation UI component rendering the webhook form events section.
 */
export function WebhookFormEventsSection({
  vm,
  hideHeader = false,
}: WebhookFormEventsSectionProps) {
  const { t } = useI18n();
  const controlId = useId();

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {!hideHeader ? (
          <div className="flex items-center gap-2.5">
            <span className="grid size-8 shrink-0 place-items-center rounded-nx-md border border-nx-line bg-nx-raised text-nx-ink-2">
              <Zap className="size-4" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-nx-ink">
                {t("webhooks.form.eventsSection")} <span className="text-destructive">*</span>
              </h3>
              <p className="text-xs text-nx-ink-2">{t("webhooks.form.eventsSectionDesc")}</p>
            </div>
          </div>
        ) : (
          <span className="text-xs font-medium text-nx-ink-2">
            {t("webhooks.form.eventsSectionDesc")}
          </span>
        )}
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="text-xs font-medium tabular-nums">
            <bdi dir="ltr">
              {vm.selectedCount} / {vm.availableEvents.length}
            </bdi>{" "}
            {t("webhooks.selected")}
          </Badge>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 px-2.5 text-xs"
            disabled={!vm.availableEvents.length}
            onClick={vm.selectAll}
          >
            {vm.allSelected ? t("webhooks.deselectAll") : t("webhooks.selectAll")}
          </Button>
        </div>
      </div>

      {vm.retainedEvents.length > 0 && (
        <div className="space-y-2 rounded-xl border border-nx-line bg-[color:color-mix(in_srgb,var(--nx-raised)_60%,var(--nx-surface))] p-3">
          <p className="text-xs text-nx-ink-2">{t("webhooks.retainedEvents")}</p>
          {vm.retainedEvents.map((key) => (
            <label
              key={key}
              htmlFor={`${controlId}-retained-${key}`}
              className="flex items-center gap-2 text-sm text-nx-ink"
            >
              <Checkbox
                id={`${controlId}-retained-${key}`}
                checked={vm.selectedEvents.includes(key)}
                onCheckedChange={() => vm.toggleEvent(key)}
              />
              <bdi dir="ltr" className="break-all font-mono text-xs">
                {key}
              </bdi>
            </label>
          ))}
        </div>
      )}

      {/* Event search filter */}
      <div className="relative">
        <Search
          className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-nx-ink-3"
          aria-hidden="true"
        />
        <Input
          placeholder={t("webhooks.form.searchEvents")}
          value={vm.eventSearchTerm}
          onChange={(e) => vm.setEventSearchTerm(e.target.value)}
          className="h-9 ps-9 text-sm"
        />
      </div>

      {vm.isLoadingEvents ? (
        <div className="space-y-2.5">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-14 rounded-nx-lg" />
          ))}
        </div>
      ) : Object.keys(vm.eventsByCategory).length === 0 && vm.eventSearchTerm.trim() ? (
        <div className="py-8 text-center text-sm text-nx-ink-2">
          <Search className="mx-auto mb-2 size-6 text-nx-ink-3" aria-hidden="true" />
          <p>{t("webhooks.form.noEventsFound")}</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-nx-lg border border-nx-line">
          <Accordion type="multiple" className="w-full">
            {Object.entries(vm.eventsByCategory).map(([category, events]) => {
              const allSelected = events.every((e) => vm.selectedEvents.includes(e.key));
              const someSelected = events.some((e) => vm.selectedEvents.includes(e.key));
              const selectedCount = events.filter((e) => vm.selectedEvents.includes(e.key)).length;
              const checkState = allSelected ? true : someSelected ? "indeterminate" : false;

              return (
                <AccordionItem
                  key={category}
                  value={category}
                  className="border-b border-nx-line last:border-b-0"
                >
                  <div className="flex items-center gap-2.5 pe-3 transition-colors duration-nx-micro ease-nx-enter hover:bg-nx-hover motion-reduce:transition-none">
                    <Checkbox
                      checked={checkState}
                      className="ms-4"
                      onCheckedChange={() => vm.selectAllInCategory(category)}
                    />
                    <AccordionTrigger className="flex-1 px-1 py-3 text-sm hover:bg-transparent hover:no-underline">
                      <div className="flex w-full items-center gap-2 text-start">
                        <span className="font-medium capitalize text-nx-ink">
                          {webhookEventCategoryLabel(t, category)}
                        </span>
                        <Badge
                          variant={selectedCount > 0 ? "secondary" : "outline"}
                          className="me-1 ms-auto text-xs font-medium tabular-nums"
                        >
                          <bdi dir="ltr">
                            {selectedCount} / {events.length}
                          </bdi>
                        </Badge>
                      </div>
                    </AccordionTrigger>
                  </div>
                  <AccordionContent className="pb-2 pt-0">
                    <div className="space-y-1 px-4 ps-10">
                      {events.map((event) => {
                        const isSelected = vm.selectedEvents.includes(event.key);
                        return (
                          <label
                            key={event.key}
                            htmlFor={`${controlId}-catalog-${event.key}`}
                            className={`flex cursor-pointer items-start gap-3 rounded-nx-md border p-2.5 transition-colors duration-nx-micro ease-nx-enter motion-reduce:transition-none ${
                              isSelected
                                ? "border-[color:color-mix(in_srgb,var(--nx-accent-fill)_55%,var(--nx-line))] bg-[color:color-mix(in_srgb,var(--nx-accent-fill)_12%,var(--nx-surface))]"
                                : "border-transparent hover:bg-nx-hover"
                            }`}
                          >
                            <Checkbox
                              id={`${controlId}-catalog-${event.key}`}
                              checked={isSelected}
                              onCheckedChange={() => vm.toggleEvent(event.key)}
                              className="mt-0.5"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-medium leading-tight text-nx-ink">
                                {webhookEventLabel(t, event.key, event.description)}
                              </p>
                              <bdi
                                dir="ltr"
                                className="mt-0.5 block font-mono text-xs leading-relaxed text-nx-ink-3"
                              >
                                {event.key}
                              </bdi>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              );
            })}
          </Accordion>
        </div>
      )}

      {vm.eventsError && (
        <p role="alert" className="flex items-center gap-1.5 text-xs text-destructive">
          <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
          {vm.eventsError}
        </p>
      )}
    </section>
  );
}
