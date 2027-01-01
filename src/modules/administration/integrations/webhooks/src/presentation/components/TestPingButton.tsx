/**
 * TestPingButton
 *
 * Sends a test webhook delivery and displays the response summary in a viewport-safe popover.
 */
"use client";

import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import { Badge } from "@core/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@core/ui/popover";
import { cn } from "@core/common/utils";
import type { WebhookTestResult } from "../../domain/entities/Webhook";
import { CheckCircle2, Clock, Send, XCircle } from "lucide-react";

interface TestPingButtonProps {
  onTest: () => void;
  isTesting: boolean;
  testResult: WebhookTestResult | null;
  onDismiss: () => void;
}

/**
 * Presentation UI component rendering the test ping action and result popover.
 */
export function TestPingButton({ onTest, isTesting, testResult, onDismiss }: TestPingButtonProps) {
  const { t } = useI18n();

  return (
    <Popover
      open={testResult !== null}
      onOpenChange={(open) => {
        if (!open) onDismiss();
      }}
    >
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onTest}
          loading={isTesting}
          className="gap-1.5"
        >
          {!isTesting && (
            <Send className="size-4 text-nx-ink-2" strokeWidth={1.75} aria-hidden="true" />
          )}
          {isTesting ? t("webhooks.testing") : t("webhooks.testPing")}
        </Button>
      </PopoverTrigger>

      {testResult && (
        <PopoverContent className="w-[min(20rem,calc(100vw-2rem))]" align="end">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              {testResult.isSuccess ? (
                <CheckCircle2
                  className="size-5 text-success"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              ) : (
                <XCircle
                  className="size-5 text-destructive"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              )}
              <span className="text-sm font-semibold text-nx-ink">
                {testResult.isSuccess ? t("webhooks.testSuccess") : t("webhooks.testFailed")}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-xs text-nx-ink-3">{t("webhooks.httpCode")}</p>
                <Badge
                  variant="outline"
                  dir="ltr"
                  className={cn(
                    "mt-0.5 py-0.5 font-mono text-xs tabular-nums leading-normal",
                    testResult.statusCode >= 200 && testResult.statusCode < 300
                      ? "text-success"
                      : "text-destructive",
                  )}
                >
                  {testResult.statusCode}
                </Badge>
              </div>
              <div>
                <p className="text-xs text-nx-ink-3">{t("webhooks.latency")}</p>
                <div className="mt-0.5 flex items-center gap-1">
                  <Clock className="size-3 text-nx-ink-3" strokeWidth={1.75} aria-hidden="true" />
                  <bdi dir="ltr" className="text-xs font-medium tabular-nums text-nx-ink">
                    {testResult.latencyMs.toFixed(0)}ms
                  </bdi>
                </div>
              </div>
            </div>

            {testResult.errorMessage && (
              <div>
                <p className="mb-1 text-xs text-nx-ink-3">{t("webhooks.errorMessage")}</p>
                <pre
                  dir="ltr"
                  className="overflow-x-auto whitespace-pre-wrap break-all rounded-nx-sm border border-destructive/30 bg-destructive/10 p-2 text-left font-mono text-xs text-destructive"
                >
                  {testResult.errorMessage}
                </pre>
              </div>
            )}

            {testResult.responsePreview && (
              <div>
                <p className="mb-1 text-xs text-nx-ink-3">{t("webhooks.responseBody")}</p>
                <pre
                  dir="ltr"
                  className="max-h-60 overflow-auto whitespace-pre-wrap break-all rounded-nx-sm border border-nx-line bg-nx-raised p-2 text-left font-mono text-xs text-nx-ink"
                >
                  {testResult.responsePreview}
                </pre>
              </div>
            )}
          </div>
        </PopoverContent>
      )}
    </Popover>
  );
}
