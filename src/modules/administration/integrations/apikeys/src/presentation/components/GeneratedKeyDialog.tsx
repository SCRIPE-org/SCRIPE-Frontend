import { useLayoutEffect, useRef, type ReactNode } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@core/ui/dialog";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import { OneTimeSecretVaultField } from "./OneTimeSecretVaultField";

interface GeneratedKeyDialogProps {
  generatedKey: string | null;
  onClose: () => void;
  onCloseAutoFocus?: (event: Event) => void;
}

/** Capture the actual submit button through the CRUD portal. The reveal has no DialogTrigger. */
export function ApiKeyCreationHost({
  children,
  formOpen,
  generatedKey,
  onClose,
}: {
  children: ReactNode;
  formOpen: boolean;
  generatedKey: string | null;
  onClose: () => void;
}) {
  const submitter = useRef<HTMLButtonElement | null>(null);
  useLayoutEffect(() => {
    return () => {
      submitter.current = null;
    };
  }, [formOpen]);

  function restoreFocus(event: Event) {
    const target = submitter.current;
    if (!target?.isConnected || target.disabled) return;
    event.preventDefault();
    target.focus();
  }

  return (
    <div
      className="space-y-5"
      onSubmitCapture={(event) => {
        if (!formOpen || !(event.nativeEvent instanceof SubmitEvent)) return;
        const target = event.nativeEvent.submitter;
        submitter.current = target instanceof HTMLButtonElement ? target : null;
      }}
    >
      {children}
      <GeneratedKeyDialog
        generatedKey={generatedKey}
        onClose={onClose}
        onCloseAutoFocus={restoreFocus}
      />
    </div>
  );
}

export function GeneratedKeyDialog({
  generatedKey,
  onClose,
  onCloseAutoFocus,
}: GeneratedKeyDialogProps) {
  const { t } = useI18n();
  return (
    <Dialog open={!!generatedKey} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="gap-5 sm:max-w-lg" onCloseAutoFocus={onCloseAutoFocus}>
        <DialogHeader className="space-y-1.5 text-start">
          <DialogTitle className="text-start text-lg font-medium tracking-tight text-nx-ink">
            {t("apikeys.created")}
          </DialogTitle>
          <DialogDescription className="text-start text-sm text-nx-ink-2">
            {t("apikeys.createdDesc")}
          </DialogDescription>
        </DialogHeader>

        <OneTimeSecretVaultField
          key={generatedKey ?? "empty"}
          secret={generatedKey}
          label={t("apikeys.plainKeyLabel")}
          helperText={t("apikeys.plainKeyDesc")}
        />

        <DialogFooter className="flex items-center justify-end gap-2 border-t border-nx-line pt-4">
          <Button
            type="button"
            className="bg-nx-lime text-nx-on-fill hover:opacity-90"
            onClick={onClose}
          >
            {t("apikeys.close")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
