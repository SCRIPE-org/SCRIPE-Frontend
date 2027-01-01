"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, Eye, EyeOff } from "lucide-react";
import { cn } from "@core/common/utils";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import {
  WEBHOOK_SIGNATURE_HEADER,
  WEBHOOK_TIMESTAMP_HEADER,
} from "../../domain/entities/WebhookMetadata";

const MASKED_SECRET_PLACEHOLDER = "••••••••••••••••••••••••••••••••";

interface WebhookOneTimeSecretFieldProps {
  secret: string;
}

/**
 * Masked-by-default one-time signing secret field strictly for Create/Rotate dialogs.
 * Never mounted on GET detail/edit views. Parent keys on `secret` and unmounts on close
 * so reveal and clipboard state always reset to masked.
 */
export function WebhookOneTimeSecretField({ secret }: WebhookOneTimeSecretFieldProps) {
  const { t } = useI18n();
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    };
  }, []);

  const handleCopy = () => {
    if (!navigator.clipboard?.writeText) {
      setCopied(false);
      setCopyError(true);
      return;
    }

    navigator.clipboard
      .writeText(secret)
      .then(() => {
        setCopyError(false);
        setCopied(true);
        if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
        resetTimerRef.current = setTimeout(() => setCopied(false), 2000);
      })
      .catch(() => {
        setCopied(false);
        setCopyError(true);
      });
  };

  return (
    <div className="space-y-3">
      <div className="rounded-nx-lg border border-nx-line bg-nx-raised">
        <div className="flex items-center justify-between gap-2 border-b border-nx-line px-3 py-2">
          <span className="text-xs font-medium text-nx-ink-2">
            {t("webhooks.secretDialog.plainSecretLabel")}
          </span>
          <span className="text-xs text-nx-ink-3">{t("webhooks.secretDialog.shownOnce")}</span>
        </div>

        <div className="flex items-center gap-1.5 px-3 py-2">
          <code
            dir="ltr"
            aria-label={t("webhooks.secretDialog.plainSecretLabel")}
            className={cn(
              "min-w-0 flex-1 font-mono text-xs leading-relaxed [overflow-wrap:anywhere]",
              revealed ? "select-all text-nx-ink" : "select-none tracking-wider text-nx-ink-2",
            )}
          >
            {revealed ? secret : MASKED_SECRET_PLACEHOLDER}
          </code>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8 shrink-0 text-nx-ink-2 hover:text-nx-ink"
            aria-pressed={revealed}
            aria-label={t(
              revealed ? "webhooks.secretDialog.hideSecret" : "webhooks.secretDialog.showSecret",
            )}
            onClick={() => setRevealed((prev) => !prev)}
          >
            {revealed ? (
              <EyeOff className="size-4" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Eye className="size-4" strokeWidth={1.75} aria-hidden="true" />
            )}
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8 shrink-0 text-nx-ink-2 hover:text-nx-ink"
            aria-label={t(
              copied ? "webhooks.secretDialog.copied" : "webhooks.secretDialog.copySecret",
            )}
            onClick={handleCopy}
          >
            {copied ? (
              <Check className="size-4 text-success" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Copy className="size-4" strokeWidth={1.75} aria-hidden="true" />
            )}
          </Button>
        </div>
      </div>

      <span className="sr-only" aria-live="polite">
        {copied
          ? t("webhooks.secretDialog.copied")
          : copyError
            ? t("webhooks.secretDialog.copyFailed")
            : ""}
      </span>

      {copyError && (
        <p role="alert" className="text-xs leading-relaxed text-nx-warning-strong">
          {t("webhooks.secretDialog.copyFailed")}
        </p>
      )}

      <p className="text-xs leading-relaxed text-nx-ink-3">
        {t("webhooks.secretDialog.oneTimeWarning")}
      </p>

      <div className="rounded-nx-lg border border-nx-line bg-nx-surface px-3 py-2.5">
        <p className="mb-2 text-xs font-medium text-nx-ink-2">
          {t("webhooks.secretDialog.signingContractTitle")}
        </p>
        <dl className="grid grid-cols-1 gap-x-4 gap-y-1.5 text-xs sm:grid-cols-[auto_minmax(0,1fr)]">
          <dt className="text-nx-ink-3">{t("webhooks.secretDialog.contractHeaderLabel")}</dt>
          <dd className="min-w-0">
            <bdi
              dir="ltr"
              className="whitespace-nowrap font-mono text-nx-ink [overflow-wrap:anywhere]"
            >
              {WEBHOOK_SIGNATURE_HEADER}
            </bdi>
          </dd>
          <dt className="text-nx-ink-3">{t("webhooks.secretDialog.contractTimestampLabel")}</dt>
          <dd className="min-w-0">
            <bdi
              dir="ltr"
              className="whitespace-nowrap font-mono text-nx-ink [overflow-wrap:anywhere]"
            >
              {WEBHOOK_TIMESTAMP_HEADER}
            </bdi>
          </dd>
          <dt className="text-nx-ink-3">{t("webhooks.secretDialog.contractFormatLabel")}</dt>
          <dd className="min-w-0">
            <bdi dir="ltr" className="font-mono text-nx-ink [overflow-wrap:anywhere]">
              {t("webhooks.secretDialog.contractFormatValue")}
            </bdi>
          </dd>
        </dl>
      </div>
    </div>
  );
}
