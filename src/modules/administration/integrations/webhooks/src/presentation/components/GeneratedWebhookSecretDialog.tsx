"use client";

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
import { WebhookOneTimeSecretField } from "./WebhookOneTimeSecretField";

interface GeneratedWebhookSecretDialogProps {
  secret: string | null;
  onClose: () => void;
  onViewWebhook?: () => void;
  onCloseAutoFocus?: (event: Event) => void;
}

/**
 * One-time signing secret dialog shown strictly after POST /api/v1/webhooks.
 * Secret starts masked; reveal and copy reset when closed or replaced.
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
      <DialogContent className="gap-4 sm:max-w-lg" onCloseAutoFocus={onCloseAutoFocus}>
        <DialogHeader className="space-y-1 text-start">
          <DialogTitle className="text-base font-medium text-nx-ink">
            {t("webhooks.secretDialog.createTitle")}
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed text-nx-ink-2">
            {t("webhooks.secretDialog.verifyHeaderHint")}
          </DialogDescription>
        </DialogHeader>

        {secret && <WebhookOneTimeSecretField key={secret} secret={secret} />}

        <DialogFooter className="flex items-center justify-end gap-2 border-t border-nx-line pt-4 sm:justify-end">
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
