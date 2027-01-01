"use client";

import { Clock } from "lucide-react";
import { resolveIntlLocale } from "@core/common/utils";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@core/ui/dialog";
import { WEBHOOK_SIGNATURE_HEADER } from "../../domain/entities/WebhookMetadata";
import { WebhookOneTimeSecretField } from "./WebhookOneTimeSecretField";

interface RotatedWebhookSecretDialogProps {
  secret: string | null;
  previousSecretExpiresAt: string | null;
  onClose: () => void;
  onCloseAutoFocus?: (event: Event) => void;
}

function formatGraceExpiry(iso: string, language: string | undefined): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  const lang = language ?? "en";
  const locale = lang.toLowerCase().startsWith("ar") ? "ar-EG-u-nu-latn" : resolveIntlLocale(lang);
  return new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(parsed);
}

function renderGraceWindowNote(note: string) {
  const parts = note.split(WEBHOOK_SIGNATURE_HEADER);
  if (parts.length !== 2) return note;
  return (
    <>
      {parts[0]}
      <bdi dir="ltr" className="whitespace-nowrap font-mono text-nx-ink">
        {WEBHOOK_SIGNATURE_HEADER}
      </bdi>
      {parts[1]}
    </>
  );
}

/**
 * One-time signing secret dialog shown strictly after
 * POST /api/v1/webhooks/{id}/rotate-secret.
 * Secret starts masked; reveal and copy reset when closed or replaced.
 */
export function RotatedWebhookSecretDialog({
  secret,
  previousSecretExpiresAt,
  onClose,
  onCloseAutoFocus,
}: RotatedWebhookSecretDialogProps) {
  const { t, language } = useI18n();

  return (
    <Dialog open={!!secret} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="gap-4 sm:max-w-lg" onCloseAutoFocus={onCloseAutoFocus}>
        <DialogHeader className="space-y-1 text-start">
          <DialogTitle className="text-base font-medium text-nx-ink">
            {t("webhooks.secretDialog.rotateTitle")}
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed text-nx-ink-2">
            {t("webhooks.secretDialog.verifyHeaderHint")}
          </DialogDescription>
        </DialogHeader>

        {secret && <WebhookOneTimeSecretField key={secret} secret={secret} />}

        {previousSecretExpiresAt && (
          <div className="flex items-start gap-2 rounded-nx-lg border border-nx-line bg-nx-raised px-3 py-2.5 text-xs leading-relaxed text-nx-ink-2">
            <Clock
              className="mt-0.5 size-3.5 shrink-0 text-nx-ink-3"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <p>
              {renderGraceWindowNote(
                t("webhooks.secretDialog.graceWindowNote", {
                  expiresAt: formatGraceExpiry(previousSecretExpiresAt, language),
                }),
              )}
            </p>
          </div>
        )}

        <DialogFooter className="flex items-center justify-end gap-2 border-t border-nx-line pt-4 sm:justify-end">
          <Button type="button" onClick={onClose}>
            {t("webhooks.secretDialog.done")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
