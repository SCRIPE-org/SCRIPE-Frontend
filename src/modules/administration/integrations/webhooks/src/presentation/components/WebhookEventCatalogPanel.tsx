/**
 * Command Center Event Catalog tab — browses authorized tenant domain events and
 * renders deterministic safe sample JSON payloads (zero real tenant PII or secrets).
 */
"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, Search } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@core/ui/card";
import { Input } from "@core/ui/input";
import { Skeleton } from "@core/ui/skeleton";
import type { WebhookEventType } from "../../domain/entities/Webhook";
import { webhookEventCategoryLabel, webhookEventLabel } from "../webhookEventLabel";

interface WebhookEventCatalogPanelProps {
  events: WebhookEventType[];
  isLoading: boolean;
}

function formatSampleJson(raw: string | null | undefined, eventKey: string): string {
  if (raw && raw.trim()) {
    try {
      return JSON.stringify(JSON.parse(raw), null, 2);
    } catch {
      return raw.trim();
    }
  }
  return JSON.stringify(
    {
      event: eventKey,
      eventId: "evt_example_000000",
      occurredAt: "2026-12-30T12:00:00Z",
      data: { resourceId: "res_example_000000" },
    },
    null,
    2,
  );
}

export function WebhookEventCatalogPanel({ events, isLoading }: WebhookEventCatalogPanelProps) {
  const { t } = useI18n();
  const [search, setSearch] = useState("");
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const term = search.trim().toLowerCase();
  const filtered = term
    ? events.filter(
        (evt) =>
          evt.key.toLowerCase().includes(term) ||
          evt.category.toLowerCase().includes(term) ||
          evt.description.toLowerCase().includes(term) ||
          webhookEventLabel(t, evt.key, evt.description).toLowerCase().includes(term),
      )
    : events;

  const grouped = filtered.reduce<Record<string, WebhookEventType[]>>((acc, evt) => {
    const key = evt.category || "general";
    if (!acc[key]) acc[key] = [];
    acc[key].push(evt);
    return acc;
  }, {});

  const activeEvent = filtered.find((evt) => evt.key === selectedKey) ?? filtered[0] ?? null;
  const sampleJson = activeEvent
    ? formatSampleJson(activeEvent.samplePayloadJson, activeEvent.key)
    : "";

  const handleCopy = () => {
    if (!activeEvent || !sampleJson) return;
    navigator.clipboard
      ?.writeText(sampleJson)
      .then(() => {
        setCopiedKey(activeEvent.key);
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => setCopiedKey(null), 1800);
      })
      .catch(() => {
        // Ignore clipboard denials in restricted browser contexts.
      });
  };

  return (
    <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-12">
      <Card className="min-w-0 rounded-2xl xl:col-span-7">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base font-semibold text-nx-ink">
                {t("webhooks.flagship.commandCenter.eventCatalogTitle")}
              </CardTitle>
              <CardDescription className="mt-0.5 text-xs text-nx-ink-3">
                {t("webhooks.flagship.commandCenter.eventCatalogSubtitle")}
              </CardDescription>
            </div>
            <Badge variant="secondary" className="text-xs tabular-nums">
              {filtered.length}
            </Badge>
          </div>
          <div className="relative mt-2">
            <Search
              className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-nx-ink-3"
              aria-hidden="true"
            />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("webhooks.form.searchEvents")}
              className="h-9 ps-9 text-sm"
            />
          </div>
        </CardHeader>
        <CardContent className="space-y-4 pt-0">
          {isLoading ? (
            <div className="space-y-2.5">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full rounded-xl" />
              ))}
            </div>
          ) : Object.keys(grouped).length === 0 ? (
            <div className="flex h-32 items-center justify-center rounded-xl border border-dashed border-nx-line px-4 text-center text-xs text-nx-ink-3">
              {t("webhooks.flagship.commandCenter.noEvents")}
            </div>
          ) : (
            Object.entries(grouped).map(([category, list]) => (
              <div key={category} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 px-1">
                  <h3 className="text-xs font-semibold text-nx-ink-2">
                    {webhookEventCategoryLabel(t, category)}
                  </h3>
                  <span className="text-xs text-nx-ink-3 tabular-nums">{list.length}</span>
                </div>
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {list.map((evt) => {
                    const isSelected = activeEvent?.key === evt.key;
                    return (
                      <Button
                        key={evt.key}
                        type="button"
                        variant="ghost"
                        aria-pressed={isSelected}
                        onClick={() => setSelectedKey(evt.key)}
                        className={
                          isSelected
                            ? "h-auto flex-col items-start gap-0.5 rounded-xl border border-[color:color-mix(in_srgb,var(--nx-accent-fill)_55%,var(--nx-line))] bg-[color:color-mix(in_srgb,var(--nx-accent-fill)_10%,var(--nx-surface))] px-3 py-2 text-start hover:bg-[color:color-mix(in_srgb,var(--nx-accent-fill)_14%,var(--nx-surface))]"
                            : "h-auto flex-col items-start gap-0.5 rounded-xl border border-[color:color-mix(in_srgb,var(--nx-line)_65%,transparent)] bg-nx-surface px-3 py-2 text-start hover:bg-nx-hover"
                        }
                      >
                        <span className="w-full truncate text-xs font-medium text-nx-ink">
                          {webhookEventLabel(t, evt.key, evt.description)}
                        </span>
                        <bdi dir="ltr" className="w-full truncate font-mono text-xs text-nx-ink-3">
                          {evt.key}
                        </bdi>
                      </Button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card className="min-w-0 rounded-2xl xl:sticky xl:top-6 xl:col-span-5">
        <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-3">
          <div className="min-w-0">
            <CardTitle className="text-sm font-semibold text-nx-ink">
              {t("webhooks.flagship.commandCenter.samplePayloadLabel")}
            </CardTitle>
            {activeEvent && (
              <CardDescription className="mt-0.5 truncate font-mono text-xs text-nx-ink-3">
                <bdi dir="ltr">{activeEvent.key}</bdi>
              </CardDescription>
            )}
          </div>
          {activeEvent && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCopy}
              className="h-8 gap-1.5 px-2.5 text-xs"
            >
              {copiedKey === activeEvent.key ? (
                <>
                  <Check className="size-3.5 text-success" aria-hidden="true" />
                  <span>{t("webhooks.flagship.commandCenter.payloadCopied")}</span>
                </>
              ) : (
                <>
                  <Copy className="size-3.5" aria-hidden="true" />
                  <span>{t("webhooks.flagship.commandCenter.copyPayload")}</span>
                </>
              )}
            </Button>
          )}
        </CardHeader>
        <CardContent className="pt-0">
          {activeEvent ? (
            <pre
              dir="ltr"
              className="max-h-[420px] overflow-auto rounded-xl border border-nx-line bg-[#111618] p-3.5 font-mono text-xs leading-relaxed text-[#e6edf0]"
            >
              {sampleJson}
            </pre>
          ) : (
            <div className="flex h-40 items-center justify-center rounded-xl border border-dashed border-nx-line px-4 text-center text-xs text-nx-ink-3">
              {t("webhooks.flagship.commandCenter.noEvents")}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
