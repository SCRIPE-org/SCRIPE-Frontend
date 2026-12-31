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
import { ShieldAlert } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";

interface RotateKeyDialogProps {
  rotatedKey: string | null;
  onClose: () => void;
  restoreFocus: () => void;
}

/**
 * Documentation for module export
 */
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
        className="sm:max-w-md"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          restoreFocus();
        }}
      >
        <DialogHeader>
          <div className="mx-auto mb-2 flex size-10 items-center justify-center rounded-nx-lg border border-warning/30 bg-warning/10 text-nx-warning-strong">
            <ShieldAlert className="size-5" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <DialogTitle className="text-center">{t("apikeys.rotate.successTitle")}</DialogTitle>
          <DialogDescription className="text-center">
            {t("apikeys.rotate.successDesc")}
          </DialogDescription>
        </DialogHeader>

        <code
          dir="ltr"
          aria-label={t("apikeys.plainKeyLabel")}
          onCopy={(event) => event.preventDefault()}
          className="block select-none break-all rounded-nx-md border border-nx-line bg-nx-raised p-3.5 font-mono text-xs leading-relaxed text-nx-ink"
        >
          {rotatedKey}
        </code>

        <DialogFooter className="sm:justify-center">
          <Button onClick={onClose} className="w-full sm:w-auto">
            {t("common.done")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
