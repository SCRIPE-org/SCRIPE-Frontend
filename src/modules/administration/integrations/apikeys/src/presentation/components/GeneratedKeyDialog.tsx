import { useLayoutEffect, useRef, type ReactNode } from "react";
import { Lock, AlertTriangle } from "lucide-react";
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
      <DialogContent className="sm:max-w-md" onCloseAutoFocus={onCloseAutoFocus}>
        <DialogHeader>
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-success/15 text-success">
            <Lock className="h-6 w-6" aria-hidden="true" />
          </div>
          <DialogTitle className="text-center">{t("apikeys.created")}</DialogTitle>
          <DialogDescription className="text-center">{t("apikeys.createdDesc")}</DialogDescription>
        </DialogHeader>

        {/* Secure Display Pane */}
        <div className="mt-4 flex gap-3 rounded-nx-md border border-warning/30 bg-warning/10 p-4 text-sm text-warning">
          <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">{t("apikeys.plainKeyWarning")}</p>
            <p className="mt-0.5 text-xs opacity-90">{t("apikeys.plainKeyDesc")}</p>
          </div>
        </div>

        <code
          dir="ltr"
          aria-label={t("apikeys.plainKeyLabel")}
          onCopy={(event) => event.preventDefault()}
          className="block select-none break-all rounded-nx-md border border-nx-line bg-nx-raised p-3 font-mono text-sm"
        >
          {generatedKey}
        </code>

        <DialogFooter className="mt-4">
          <Button type="button" variant="secondary" onClick={onClose}>
            {t("apikeys.close")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
