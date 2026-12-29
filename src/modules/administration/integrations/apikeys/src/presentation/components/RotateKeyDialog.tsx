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
          <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-warning/15 text-warning">
            <ShieldAlert className="h-5 w-5" />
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
          className="block select-none break-all rounded-nx-md border border-nx-line bg-nx-raised p-3 font-mono text-sm"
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
