"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@core/ui/dialog";
import { Button } from "@core/ui/button";
import { Badge } from "@core/ui/badge";
import { useI18n } from "@core/providers/i18n-provider";
import { AlertTriangle, Loader2 } from "lucide-react";
import type { Contact } from "../../../domain/entities/Contact";

interface DeleteContactDialogProps {
  contact: Contact | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (id: string) => Promise<void>;
  onSuccess?: () => void;
}

/**
 * Confirmation dialog for soft-deleting a contact record.
 */
export function DeleteContactDialog({
  contact,
  open,
  onOpenChange,
  onConfirm,
  onSuccess,
}: DeleteContactDialogProps) {
  const { t } = useI18n();

  const [error, setError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  if (!contact) return null;

  const handleConfirm = async () => {
    try {
      setIsDeleting(true);
      setError(null);
      await onConfirm(contact.id);
      onOpenChange(false);
      if (onSuccess) onSuccess();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to delete contact";
      setError(message);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-destructive">
                {t("contact.dialog.deleteTitle")}
              </DialogTitle>
              <DialogDescription>{t("contact.dialog.deleteWarning")}</DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-3 py-3">
          {error && (
            <div className="rounded-md border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
              {error}
            </div>
          )}

          <div className="bg-nx-raised border-nx-line space-y-1.5 rounded-lg border p-3">
            <div className="text-xs text-nx-ink-3">Target Entity:</div>
            <div className="flex items-center justify-between">
              <span className="font-semibold text-nx-ink">{contact.displayName}</span>
              <Badge variant={contact.isPerson ? "info" : "success"}>{contact.type}</Badge>
            </div>
            <div className="truncate font-mono text-xs text-nx-ink-3">ID: {contact.id}</div>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isDeleting}
          >
            {t("contact.dialog.cancel")}
          </Button>
          <Button type="button" variant="destructive" onClick={handleConfirm} disabled={isDeleting}>
            {isDeleting ? (
              <>
                <Loader2 className="me-2 h-4 w-4 animate-spin" />
                {t("contact.dialog.deleteConfirmBtn")}...
              </>
            ) : (
              t("contact.dialog.deleteConfirmBtn")
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
