"use client";

import { Code2, FileJson, ShieldCheck, Terminal } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { cn, resolveIntlLocale } from "@core/common/utils";
import { Badge } from "@core/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@core/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@core/ui/tabs";
import type { WebhookDeliveryLog } from "../../domain/entities/Webhook";
import {
  WEBHOOK_SIGNATURE_HEADER,
  WEBHOOK_TIMESTAMP_HEADER,
} from "../../domain/entities/WebhookMetadata";

interface WebhookPayloadInspectorProps {
  log: WebhookDeliveryLog | null;
  className?: string;
}

function formatJsonOrRaw(raw: string): string {
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return raw;
  }
}

/**
 * Tabbed payload, headers, X-Webhook-Signature contract, and response inspector
 * backed strictly by real `WebhookDeliveryLog` attempt data.
 */
export function WebhookPayloadInspector({ log, className }: WebhookPayloadInspectorProps) {
  const { t, language } = useI18n();
  const numbers = new Intl.NumberFormat(resolveIntlLocale(language));

  if (!log) {
    return (
      <Card className={cn("min-w-0", className)}>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Code2 className="size-4 text-nx-ink-3" strokeWidth={1.75} aria-hidden="true" />
            {t("webhooks.flagship.detail.payloadInspectorTitle")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="rounded-nx-md border border-dashed border-nx-line px-4 py-8 text-center text-xs text-nx-ink-3">
            {t("webhooks.flagship.detail.recentDeliveriesEmpty")}
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={cn("min-w-0", className)}>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0 pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Code2 className="size-4 text-nx-ink-3" strokeWidth={1.75} aria-hidden="true" />
          {t("webhooks.flagship.detail.payloadInspectorTitle")}
        </CardTitle>
        <div className="flex items-center gap-2 text-xs">
          <Badge
            variant={
              log.httpStatusCode >= 200 && log.httpStatusCode < 300
                ? "success"
                : log.httpStatusCode >= 400
                  ? "danger"
                  : "warning"
            }
            className="font-mono text-xs tabular-nums"
          >
            <bdi dir="ltr">{log.httpStatusCode || "—"}</bdi>
          </Badge>
          {log.latencyMs > 0 && (
            <span className="text-xs text-nx-ink-2">
              <bdi dir="ltr" className="font-medium tabular-nums text-nx-ink">
                {numbers.format(Math.round(log.latencyMs))}
              </bdi>{" "}
              {t("webhooks.flagship.kpi.msUnit")}
            </span>
          )}
        </div>
      </CardHeader>
      <CardContent className="min-w-0 max-w-full overflow-hidden">
        <Tabs defaultValue="payload" className="min-w-0 max-w-full space-y-3">
          <TabsList className="flex w-full max-w-full min-w-0 justify-start overflow-x-auto">
            <TabsTrigger value="payload" className="gap-1.5 text-xs">
              <FileJson className="size-3.5" aria-hidden="true" />
              {t("webhooks.flagship.detail.tabPayload")}
            </TabsTrigger>
            <TabsTrigger value="headers" className="gap-1.5 text-xs">
              <Terminal className="size-3.5" aria-hidden="true" />
              {t("webhooks.flagship.detail.tabHeaders")}
            </TabsTrigger>
            <TabsTrigger value="signature" className="gap-1.5 text-xs">
              <ShieldCheck className="size-3.5" aria-hidden="true" />
              {t("webhooks.flagship.detail.tabSignature")}
            </TabsTrigger>
            <TabsTrigger value="response" className="gap-1.5 text-xs">
              <Code2 className="size-3.5" aria-hidden="true" />
              {t("webhooks.flagship.detail.tabResponse")}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="payload" className="mt-0">
            {log.payloadJson ? (
              <pre
                dir="ltr"
                className="nexus-custom-scrollbar overscroll-contain max-h-60 overflow-auto whitespace-pre-wrap break-all rounded-nx-md border border-nx-line bg-nx-raised p-3 text-left font-mono text-xs text-nx-ink"
              >
                {formatJsonOrRaw(log.payloadJson)}
              </pre>
            ) : (
              <p className="rounded-nx-md border border-dashed border-nx-line px-4 py-6 text-center text-xs text-nx-ink-3">
                {t("webhooks.flagship.detail.payloadEmpty")}
              </p>
            )}
          </TabsContent>

          <TabsContent value="headers" className="mt-0">
            {log.requestHeaders ? (
              <pre
                dir="ltr"
                className="nexus-custom-scrollbar overscroll-contain max-h-60 overflow-auto whitespace-pre-wrap break-all rounded-nx-md border border-nx-line bg-nx-raised p-3 text-left font-mono text-xs text-nx-ink"
              >
                {formatJsonOrRaw(log.requestHeaders)}
              </pre>
            ) : (
              <p className="rounded-nx-md border border-dashed border-nx-line px-4 py-6 text-center text-xs text-nx-ink-3">
                {t("webhooks.flagship.detail.headersEmpty")}
              </p>
            )}
          </TabsContent>

          <TabsContent value="signature" className="mt-0">
            <div className="space-y-2.5 rounded-xl border border-nx-line bg-[color:color-mix(in_srgb,var(--nx-raised)_60%,var(--nx-surface))] p-3.5 text-xs">
              <dl className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <div>
                  <dt className="text-nx-ink-3">
                    {t("webhooks.flagship.detail.signatureHeaderLabel")}
                  </dt>
                  <dd className="mt-0.5 font-mono font-semibold text-nx-ink">
                    <bdi dir="ltr">{WEBHOOK_SIGNATURE_HEADER}</bdi>
                  </dd>
                </div>
                <div>
                  <dt className="text-nx-ink-3">
                    {t("webhooks.flagship.detail.timestampHeaderLabel")}
                  </dt>
                  <dd className="mt-0.5 font-mono font-semibold text-nx-ink">
                    <bdi dir="ltr">{WEBHOOK_TIMESTAMP_HEADER}</bdi>
                  </dd>
                </div>
                <div>
                  <dt className="text-nx-ink-3">
                    {t("webhooks.flagship.detail.signatureAlgorithm")}
                  </dt>
                  <dd className="mt-0.5 font-mono font-semibold text-nx-ink">
                    <bdi dir="ltr">HMAC-SHA256</bdi>
                  </dd>
                </div>
              </dl>
              <code
                dir="ltr"
                className="block rounded-nx-sm border border-nx-line bg-nx-surface px-2.5 py-2 font-mono text-xs text-nx-ink-2 [overflow-wrap:anywhere]"
              >
                {t("webhooks.signatureFormula")}
              </code>
              <p className="leading-relaxed text-nx-ink-3">{t("webhooks.dualSignatureNote")}</p>
            </div>
          </TabsContent>

          <TabsContent value="response" className="mt-0 space-y-2.5">
            {log.errorMessage && (
              <pre
                dir="ltr"
                className="nexus-custom-scrollbar overscroll-contain max-h-32 overflow-auto whitespace-pre-wrap break-all rounded-nx-md border border-destructive/30 bg-destructive/10 p-3 text-left font-mono text-xs text-destructive"
              >
                {log.errorMessage}
              </pre>
            )}
            {log.responseBody ? (
              <pre
                dir="ltr"
                className="nexus-custom-scrollbar overscroll-contain max-h-60 overflow-auto whitespace-pre-wrap break-all rounded-nx-md border border-nx-line bg-nx-raised p-3 text-left font-mono text-xs text-nx-ink"
              >
                {log.responseBody}
              </pre>
            ) : !log.errorMessage ? (
              <p className="rounded-nx-md border border-dashed border-nx-line px-4 py-6 text-center text-xs text-nx-ink-3">
                {t("webhooks.flagship.detail.responseEmpty")}
              </p>
            ) : null}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
