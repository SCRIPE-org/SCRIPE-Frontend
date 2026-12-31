"use client";

import { useId } from "react";
import { AlertCircle, CheckCircle2, Layers, Search, Zap } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { resolveIntlLocale } from "@core/common/utils";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Checkbox } from "@core/ui/checkbox";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { RadioGroup, RadioGroupItem } from "@core/ui/radio-group";
import { Skeleton } from "@core/ui/skeleton";
import { webhookEventCategoryLabel, webhookEventLabel } from "../webhookEventLabel";
import type { WebhookFormViewModel } from "../viewmodels/useWebhookFormViewModel";

interface WebhookWizardEventsStepProps {
  vm: WebhookFormViewModel;
}

const modeTileClass = (selected: boolean) =>
  selected
    ? "border-[color:color-mix(in_srgb,var(--nx-accent-fill)_58%,var(--nx-line))] bg-[color:color-mix(in_srgb,var(--nx-accent-fill)_12%,var(--nx-surface))] dark:border-[color:color-mix(in_srgb,var(--nx-accent-fill)_40%,transparent)] dark:bg-nx-accent-wash"
    : "border-[color:color-mix(in_srgb,var(--nx-line)_70%,transparent)] bg-nx-surface hover:border-nx-line-hi hover:bg-nx-hover";

/**
 * Step 2 of the 5-step webhook wizard: `All events` vs `Selected events` toggle
 * plus a 4-column categorized event checklist grid (CN-VR-26).
 */
export function WebhookWizardEventsStep({ vm }: WebhookWizardEventsStepProps) {
  const { t, direction, language } = useI18n();
  const numbers = new Intl.NumberFormat(resolveIntlLocale(language));
  const controlId = useId();
  const categories = Object.entries(vm.eventsByCategory);
  const modeValue = vm.subscribeAllEvents ? "all" : "selected";

  return (
    <section className="space-y-4">
      <div className="space-y-2.5">
        <Label className="text-sm font-medium text-nx-ink">
          {t("webhooks.flagship.wizard.eventsModeLabel")}
        </Label>
        <RadioGroup
          dir={direction}
          value={modeValue}
          onValueChange={(next) => vm.setSubscribeAllEvents(next === "all")}
          className="grid grid-cols-1 gap-3 sm:grid-cols-2"
        >
          <Label
            htmlFor={`${controlId}-mode-all`}
            className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors duration-nx-micro ${modeTileClass(vm.subscribeAllEvents)}`}
          >
            <RadioGroupItem value="all" id={`${controlId}-mode-all`} className="mt-0.5" />
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-1.5 text-sm font-semibold text-nx-ink">
                <Layers className="size-3.5 text-nx-ink-3" strokeWidth={1.75} aria-hidden="true" />
                <span>{t("webhooks.flagship.wizard.allEventsMode")}</span>
              </div>
              <p className="text-xs leading-relaxed text-nx-ink-2">
                {t("webhooks.flagship.wizard.allEventsModeHint")}
              </p>
            </div>
          </Label>

          <Label
            htmlFor={`${controlId}-mode-selected`}
            className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors duration-nx-micro ${modeTileClass(!vm.subscribeAllEvents)}`}
          >
            <RadioGroupItem value="selected" id={`${controlId}-mode-selected`} className="mt-0.5" />
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-1.5 text-sm font-semibold text-nx-ink">
                <Zap className="size-3.5 text-nx-ink-3" strokeWidth={1.75} aria-hidden="true" />
                <span>{t("webhooks.flagship.wizard.selectedEventsMode")}</span>
              </div>
              <p className="text-xs leading-relaxed text-nx-ink-2">
                {t("webhooks.flagship.wizard.selectedEventsModeHint")}
              </p>
            </div>
          </Label>
        </RadioGroup>
      </div>

      {vm.subscribeAllEvents ? (
        <div className="flex items-start gap-2.5 rounded-xl border border-[color:color-mix(in_srgb,var(--nx-accent-fill)_40%,var(--nx-line))] bg-[color:color-mix(in_srgb,var(--nx-accent-fill)_8%,var(--nx-surface))] p-4 text-xs leading-relaxed text-nx-ink-2">
          <CheckCircle2
            className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <div className="space-y-1">
            <p className="text-sm font-medium text-nx-ink">
              {t("webhooks.flagship.edit.subscribeAllLabel")}
            </p>
            <p>{t("webhooks.flagship.edit.subscribeAllHint")}</p>
            <Badge variant="secondary" className="mt-1 tabular-nums">
              <bdi dir="ltr">{numbers.format(vm.availableEvents.length)}</bdi>{" "}
              {t("webhooks.events")}
            </Badge>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="relative min-w-0 flex-1 basis-56">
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
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="text-xs font-medium tabular-nums">
                <bdi dir="ltr">
                  {numbers.format(vm.selectedCount)} / {numbers.format(vm.availableEvents.length)}
                </bdi>{" "}
                {t("webhooks.selected")}
              </Badge>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 px-2.5 text-xs"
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
              <div className="flex flex-wrap gap-3">
                {vm.retainedEvents.map((key) => (
                  <label
                    key={key}
                    htmlFor={`${controlId}-retained-${key}`}
                    className="flex cursor-pointer items-center gap-2 text-xs text-nx-ink"
                  >
                    <Checkbox
                      id={`${controlId}-retained-${key}`}
                      checked={vm.selectedEvents.includes(key)}
                      onCheckedChange={() => vm.toggleEvent(key)}
                    />
                    <bdi dir="ltr" className="break-all font-mono">
                      {key}
                    </bdi>
                  </label>
                ))}
              </div>
            </div>
          )}

          {vm.isLoadingEvents ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {Array.from({ length: 4 }, (_, i) => (
                <Skeleton key={i} className="h-36 rounded-xl" />
              ))}
            </div>
          ) : categories.length === 0 ? (
            <div className="rounded-xl border border-dashed border-nx-line py-8 text-center text-sm text-nx-ink-2">
              <Search className="mx-auto mb-2 size-6 text-nx-ink-3" aria-hidden="true" />
              <p>{t("webhooks.form.noEventsFound")}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {categories.map(([category, events]) => {
                const allCatSelected = events.every((e) => vm.selectedEvents.includes(e.key));
                const someCatSelected = events.some((e) => vm.selectedEvents.includes(e.key));
                const catSelectedCount = events.filter((e) =>
                  vm.selectedEvents.includes(e.key),
                ).length;
                const checkState = allCatSelected
                  ? true
                  : someCatSelected
                    ? "indeterminate"
                    : false;
                const catTitle = webhookEventCategoryLabel(t, category);

                return (
                  <div
                    key={category}
                    className={`flex min-w-0 flex-col rounded-xl border p-3 transition-colors duration-nx-micro ${
                      catSelectedCount > 0
                        ? "border-[color:color-mix(in_srgb,var(--nx-accent-fill)_42%,var(--nx-line))] bg-[color:color-mix(in_srgb,var(--nx-accent-fill)_6%,var(--nx-surface))]"
                        : "border-[color:color-mix(in_srgb,var(--nx-line)_70%,transparent)] bg-nx-surface"
                    }`}
                  >
                    <label
                      htmlFor={`${controlId}-cat-${category}`}
                      className="flex cursor-pointer items-center justify-between gap-2 border-b border-[color:color-mix(in_srgb,var(--nx-line)_60%,transparent)] pb-2"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <Checkbox
                          id={`${controlId}-cat-${category}`}
                          checked={checkState}
                          onCheckedChange={() => vm.selectAllInCategory(category)}
                        />
                        <span className="truncate text-xs font-semibold capitalize text-nx-ink">
                          {catTitle}
                        </span>
                      </span>
                      <span
                        dir="ltr"
                        className="shrink-0 text-xs font-medium tabular-nums text-nx-ink-3"
                      >
                        {numbers.format(catSelectedCount)}/{numbers.format(events.length)}
                      </span>
                    </label>

                    <div className="mt-2 space-y-1.5">
                      {events.map((event) => {
                        const isSelected = vm.selectedEvents.includes(event.key);
                        return (
                          <label
                            key={event.key}
                            htmlFor={`${controlId}-evt-${event.key}`}
                            className="flex cursor-pointer items-start gap-2 rounded-lg p-1.5 transition-colors hover:bg-nx-hover"
                          >
                            <Checkbox
                              id={`${controlId}-evt-${event.key}`}
                              checked={isSelected}
                              onCheckedChange={() => vm.toggleEvent(event.key)}
                              className="mt-0.5"
                            />
                            <div className="min-w-0 flex-1">
                              <span className="block truncate text-xs font-medium text-nx-ink">
                                {webhookEventLabel(t, event.key, event.description)}
                              </span>
                              <bdi
                                dir="ltr"
                                className="block truncate font-mono text-xs text-nx-ink-3"
                              >
                                {event.key}
                              </bdi>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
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
