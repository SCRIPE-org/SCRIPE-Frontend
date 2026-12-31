"use client";

import { AlertTriangle, Lock } from "lucide-react";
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

interface GeneratedWebhookSecretDialogProps {
  secret: string | null;
  onClose: () => void;
  onViewWebhook?: () => void;
  onCloseAutoFocus?: (event: Event) => void;
}

/**
 * One-time signing secret reveal dialog shown strictly after POST /api/v1/webhooks.
 * Enforces select-none + onCopy prevention with zero clipboard persistence.
 */
export function GeneratedWebhookSecretDialog({
  secret,
  onClose,
  onViewWebhook,
  onCloseAutoFocus,
}: GeneratedWebhookSecretDialogProps) {
  const { t } = useI18n();

  return (
    <Dialog open={!!secret} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md" onCloseAutoFocus={onCloseAutoFocus}>
        <DialogHeader>
          <div className="mx-auto mb-2 flex size-10 items-center justify-center rounded-nx-lg border border-nx-line bg-nx-raised text-nx-ink">
            <Lock className="size-5" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <DialogTitle className="text-center">
            {t("webhooks.secretDialog.createTitle")}
          </DialogTitle>
          <DialogDescription className="text-center">
            {t("webhooks.secretDialog.verifyHeaderHint")}
          </DialogDescription>
        </DialogHeader>

        <div className="mt-2 flex gap-2.5 rounded-nx-md border border-warning/30 bg-warning/10 p-3 text-xs leading-relaxed text-nx-warning-strong">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-semibold text-nx-ink">{t("webhooks.secretDialog.oneTimeWarning")}</p>
            <p className="text-nx-ink-2">{t("webhooks.secretDialog.copyBlockedHint")}</p>
          </div>
        </div>

        <code
          dir="ltr"
          aria-label={t("webhooks.secretDialog.plainSecretLabel")}
          onCopy={(event) => event.preventDefault()}
          className="block select-none break-all rounded-nx-md border border-nx-line bg-nx-raised p-3.5 font-mono text-xs leading-relaxed text-nx-ink"
        >
          {secret}
        </code>

        <p className="text-xs text-nx-ink-3">
          <bdi dir="ltr" className="font-mono text-nx-ink-2">
            {t("webhooks.signatureFormula")}
          </bdi>
        </p>

        <DialogFooter className="mt-2 gap-2">
          {onViewWebhook && (
            <Button type="button" variant="outline" onClick={onViewWebhook}>
              {t("webhooks.secretDialog.viewWebhook")}
            </Button>
          )}
          <Button type="button" onClick={onClose}>
            {t("webhooks.secretDialog.done")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
