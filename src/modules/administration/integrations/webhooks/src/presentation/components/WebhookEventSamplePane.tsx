"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, Send } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import type { WebhookEventType, WebhookTestResult } from "../../domain/entities/Webhook";
import { webhookEventCategoryLabel, webhookEventLabel } from "../webhookEventLabel";

interface WebhookEventSamplePaneProps {
  event: WebhookEventType;
  canTest: boolean;
  isWebhookActive: boolean;
  isTesting: boolean;
  isSendingActive: boolean;
  activeResult: WebhookTestResult | null;
  onSendSample: (eventType: string) => void;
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

/**
 * Right-hand sample JSON preview, Copy JSON, and live Send sample event controls
 * for `WebhookEventExplorerPanel`.
 */
export function WebhookEventSamplePane({
  event,
  canTest,
  isWebhookActive,
  isTesting,
  isSendingActive,
  activeResult,
  onSendSample,
}: WebhookEventSamplePaneProps) {
  const { t } = useI18n();
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [copyError, setCopyError] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const sampleJson = formatSampleJson(event.samplePayloadJson, event.key);

  const handleCopyJson = () => {
    if (!navigator.clipboard?.writeText) {
      setCopiedKey(null);
      setCopyError(true);
      return;
    }
    navigator.clipboard
      .writeText(sampleJson)
      .then(() => {
        setCopyError(false);
        setCopiedKey(event.key);
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => setCopiedKey(null), 1800);
      })
      .catch(() => {
        setCopiedKey(null);
        setCopyError(true);
      });
  };

  return (
    <div className="min-w-0 space-y-3 lg:col-span-7">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-mono text-xs font-medium text-nx-ink">
            <bdi dir="ltr">{event.key}</bdi>
          </p>
          {event.description && (
            <p className="mt-0.5 text-xs text-nx-ink-3">
              {webhookEventLabel(t, event.key, event.description)}
            </p>
          )}
        </div>
        <Badge variant="outline" className="shrink-0 text-xs">
          {webhookEventCategoryLabel(t, event.category || "general")}
        </Badge>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleCopyJson}
          className="gap-1.5 text-xs"
        >
          {copiedKey === event.key ? (
            <Check className="size-3.5 text-success" aria-hidden="true" />
          ) : (
            <Copy className="size-3.5" aria-hidden="true" />
          )}
          {t(
            copiedKey === event.key
              ? "webhooks.flagship.explorer.jsonCopied"
              : "webhooks.flagship.explorer.copyJson",
          )}
        </Button>

        {canTest && (
          <Button
            type="button"
            size="sm"
            disabled={!isWebhookActive || isTesting}
            loading={isSendingActive}
            onClick={() => onSendSample(event.key)}
            className="gap-1.5 text-xs font-medium"
          >
            {!isSendingActive && (
              <Send className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
            )}
            {t("webhooks.flagship.explorer.sendSample")}
          </Button>
        )}

        {activeResult && (
          <Badge
            variant={activeResult.isSuccess ? "success" : "danger"}
            className="font-mono text-xs tabular-nums"
          >
            <bdi>
              {!activeResult.statusCode
                ? t("webhooks.testNoResponse")
                : t("webhooks.testResultMeta", {
                    statusCode: activeResult.statusCode,
                    latencyMs: Math.round(activeResult.latencyMs),
                  })}
            </bdi>
          </Badge>
        )}
      </div>

      {copyError && (
        <p role="alert" className="text-xs text-nx-warning-strong">
          {t("webhooks.flagship.verifyKit.copyFailed")}
        </p>
      )}

      {canTest && !isWebhookActive && (
        <p className="text-xs text-nx-ink-3">{t("webhooks.flagship.explorer.inactiveHint")}</p>
      )}

      <pre
        dir="ltr"
        className="nexus-custom-scrollbar overscroll-contain max-h-80 overflow-auto whitespace-pre-wrap rounded-xl border border-nx-line bg-[#0f1419] p-4 text-start font-mono text-xs leading-relaxed text-[#e6edf3] [overflow-wrap:anywhere]"
      >
        <code>{sampleJson}</code>
      </pre>
    </div>
  );
}
