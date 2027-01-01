"use client";

/**
 * WebhookEventExplorerPanel
 *
 * Interactive Event Catalog schema explorer and live sample event tester mounted
 * inside `WebhookDetailView -> Security & payload`.
 * Consumes real `GET /api/v1/webhooks/events` entries and triggers real
 * `POST /api/v1/webhooks/{id}/test` with `{ eventType }`.
 * Fails closed on FLS: never reveals subscribed flags when `events` or
 * `subscribeAllEvents` is restricted.
 */
import { useState } from "react";
import { FileJson, Search } from "lucide-react";
import { cn, resolveIntlLocale } from "@core/common/utils";
import { useI18n } from "@core/providers/i18n-provider";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@core/ui/card";
import { Input } from "@core/ui/input";
import { Skeleton } from "@core/ui/skeleton";
import type { WebhookEventType, WebhookTestResult } from "../../domain/entities/Webhook";
import { webhookEventCategoryLabel, webhookEventLabel } from "../webhookEventLabel";
import { WebhookEventSamplePane } from "./WebhookEventSamplePane";

interface WebhookEventExplorerPanelProps {
  events: WebhookEventType[];
  isLoading: boolean;
  subscribedEvents: readonly string[];
  subscribeAllEvents: boolean;
  isEventsRestricted: boolean;
  isSubscribeAllRestricted: boolean;
  canTest: boolean;
  isWebhookActive: boolean;
  isTesting: boolean;
  testingEventType: string | null;
  testResult: WebhookTestResult | null;
  lastTestedEventType: string | null;
  onSendSample: (eventType: string) => void;
  className?: string;
}

/**
 * Split 2-column event explorer with FLS-safe subscription filtering,
 * dark sample JSON surface, Copy JSON, and live Send sample event.
 */
export function WebhookEventExplorerPanel({
  events,
  isLoading,
  subscribedEvents,
  subscribeAllEvents,
  isEventsRestricted,
  isSubscribeAllRestricted,
  canTest,
  isWebhookActive,
  isTesting,
  testingEventType,
  testResult,
  lastTestedEventType,
  onSendSample,
  className,
}: WebhookEventExplorerPanelProps) {
  const { t, language } = useI18n();
  const numbers = new Intl.NumberFormat(resolveIntlLocale(language));
  const [search, setSearch] = useState("");
  const [filterMode, setFilterMode] = useState<"all" | "subscribed">("all");
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const showSubscriptions = !isEventsRestricted && !isSubscribeAllRestricted;
  const subscribedSet = new Set(showSubscriptions ? subscribedEvents : []);
  const isEventSubscribed = (key: string) =>
    showSubscriptions && (subscribeAllEvents || subscribedSet.has(key));

  const effectiveFilterMode = showSubscriptions ? filterMode : "all";
  const subscribedCount = showSubscriptions
    ? events.filter((evt) => isEventSubscribed(evt.key)).length
    : 0;

  const term = search.trim().toLowerCase();
  const filtered = events.filter((evt) => {
    if (effectiveFilterMode === "subscribed" && !isEventSubscribed(evt.key)) return false;
    if (!term) return true;
    return (
      evt.key.toLowerCase().includes(term) ||
      evt.category.toLowerCase().includes(term) ||
      evt.description.toLowerCase().includes(term) ||
      webhookEventLabel(t, evt.key, evt.description).toLowerCase().includes(term)
    );
  });

  const activeEvent = filtered.find((evt) => evt.key === selectedKey) ?? filtered[0] ?? null;
  const activeResult = activeEvent && lastTestedEventType === activeEvent.key ? testResult : null;
  const isSendingActive = Boolean(activeEvent && isTesting && testingEventType === activeEvent.key);

  return (
    <Card className={cn("min-w-0 rounded-2xl", className)}>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <span className="grid size-8 shrink-0 place-items-center rounded-nx-md border border-nx-line bg-nx-raised text-nx-ink-2">
              <FileJson className="size-4" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <CardTitle className="text-base">{t("webhooks.flagship.explorer.title")}</CardTitle>
              <CardDescription className="mt-0.5 text-xs">
                {t("webhooks.flagship.explorer.subtitle")}
              </CardDescription>
            </div>
          </div>

          <Badge variant="secondary" className="text-xs tabular-nums">
            {numbers.format(filtered.length)}
          </Badge>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {showSubscriptions && (
            <fieldset
              aria-label={t("webhooks.flagship.explorer.filterLabel")}
              className="flex items-center gap-1 rounded-nx-md border border-nx-line bg-nx-raised p-0.5"
            >
              <Button
                type="button"
                variant={effectiveFilterMode === "all" ? "secondary" : "ghost"}
                size="sm"
                aria-pressed={effectiveFilterMode === "all"}
                onClick={() => setFilterMode("all")}
                className="h-7 px-2.5 text-xs"
              >
                {t("webhooks.flagship.explorer.filterAll", { count: events.length })}
              </Button>
              <Button
                type="button"
                variant={effectiveFilterMode === "subscribed" ? "secondary" : "ghost"}
                size="sm"
                aria-pressed={effectiveFilterMode === "subscribed"}
                onClick={() => setFilterMode("subscribed")}
                className="h-7 px-2.5 text-xs"
              >
                {t("webhooks.flagship.explorer.filterSubscribed", { count: subscribedCount })}
              </Button>
            </fieldset>
          )}

          <div className="relative min-w-0 flex-1 sm:max-w-xs">
            <Search
              className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-nx-ink-3"
              aria-hidden="true"
            />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t("webhooks.form.searchEvents")}
              aria-label={t("webhooks.form.searchEvents")}
              className="h-8 ps-9 text-xs"
            />
          </div>
        </div>
      </CardHeader>

      <CardContent className="min-w-0 max-w-full pt-0">
        {isLoading ? (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="space-y-2 lg:col-span-5">
              {Array.from({ length: 4 }, (_, index) => (
                <Skeleton key={index} className="h-12 w-full rounded-xl" />
              ))}
            </div>
            <Skeleton className="h-72 w-full rounded-xl lg:col-span-7" />
          </div>
        ) : filtered.length === 0 ? (
          <p className="rounded-xl border border-dashed border-nx-line px-4 py-8 text-center text-xs text-nx-ink-3">
            {t("webhooks.flagship.explorer.empty")}
          </p>
        ) : (
          <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12">
            <div className="nexus-custom-scrollbar overscroll-contain max-h-96 space-y-1.5 overflow-y-auto pe-1 lg:col-span-5">
              {filtered.map((evt) => {
                const isSelected = activeEvent?.key === evt.key;
                const subscribed = isEventSubscribed(evt.key);
                return (
                  <Button
                    key={evt.key}
                    type="button"
                    variant="ghost"
                    aria-pressed={isSelected}
                    onClick={() => setSelectedKey(evt.key)}
                    className={cn(
                      "h-auto w-full flex-col items-start gap-1 rounded-xl border px-3 py-2 text-start",
                      isSelected
                        ? "border-[color:color-mix(in_srgb,var(--nx-accent-fill)_55%,var(--nx-line))] bg-[color:color-mix(in_srgb,var(--nx-accent-fill)_10%,var(--nx-surface))] hover:bg-[color:color-mix(in_srgb,var(--nx-accent-fill)_14%,var(--nx-surface))]"
                        : "border-nx-line bg-nx-surface hover:bg-nx-hover",
                    )}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="min-w-0 truncate text-xs font-medium text-nx-ink">
                        {webhookEventLabel(t, evt.key, evt.description)}
                      </span>
                      {subscribed && (
                        <Badge variant="success" className="shrink-0 py-0 text-xs leading-normal">
                          {t("webhooks.flagship.explorer.subscribedBadge")}
                        </Badge>
                      )}
                    </div>
                    <div className="flex w-full items-center justify-between gap-2 text-xs text-nx-ink-3">
                      <bdi dir="ltr" className="min-w-0 truncate font-mono">
                        {evt.key}
                      </bdi>
                      <span className="shrink-0">
                        {webhookEventCategoryLabel(t, evt.category || "general")}
                      </span>
                    </div>
                  </Button>
                );
              })}
            </div>

            {activeEvent && (
              <WebhookEventSamplePane
                key={activeEvent.key}
                event={activeEvent}
                canTest={canTest}
                isWebhookActive={isWebhookActive}
                isTesting={isTesting}
                isSendingActive={isSendingActive}
                activeResult={activeResult}
                onSendSample={onSendSample}
              />
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
