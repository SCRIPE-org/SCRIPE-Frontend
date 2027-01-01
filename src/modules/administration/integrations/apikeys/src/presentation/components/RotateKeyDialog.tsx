"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@core/ui/dialog";
import { Button } from "@core/ui/button";
import { useI18n } from "@core/providers/i18n-provider";
import { OneTimeSecretVaultField } from "./OneTimeSecretVaultField";

interface RotateKeyDialogProps {
  rotatedKey: string | null;
  onClose: () => void;
  restoreFocus: () => void;
}

/** One-time rotated API key secret dialog using the quiet vault reveal field. */
export function RotateKeyDialog({ rotatedKey, onClose, restoreFocus }: RotateKeyDialogProps) {
  const { t } = useI18n();
  return (
    <Dialog
      open={!!rotatedKey}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        className="gap-5 sm:max-w-lg"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          restoreFocus();
        }}
      >
        <DialogHeader className="space-y-1.5 text-start">
          <DialogTitle className="text-start text-lg font-medium tracking-tight text-nx-ink">
            {t("apikeys.rotate.successTitle")}
          </DialogTitle>
          <DialogDescription className="text-start text-sm text-nx-ink-2">
            {t("apikeys.rotate.successDesc")}
          </DialogDescription>
        </DialogHeader>

        <OneTimeSecretVaultField
          key={rotatedKey ?? "empty"}
          secret={rotatedKey}
          label={t("apikeys.plainKeyLabel")}
          helperText={t("apikeys.plainKeyDesc")}
        />

        <DialogFooter className="flex items-center justify-end gap-2 border-t border-nx-line pt-4">
          <Button
            type="button"
            onClick={onClose}
            className="bg-nx-lime text-nx-on-fill hover:opacity-90"
          >
            {t("common.done")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
