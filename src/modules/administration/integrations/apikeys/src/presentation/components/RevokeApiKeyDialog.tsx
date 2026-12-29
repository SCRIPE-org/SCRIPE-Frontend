"use client";

import { useIsFieldRestricted } from "@core/hooks/use-restricted-fields";
import { useI18n } from "@core/providers/i18n-provider";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
} from "@core/ui/alert-dialog";

interface RevokeApiKeyDialogProps {
  name: string;
  open: boolean;
  disabled: boolean;
  pending?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  restoreFocus: () => void;
}

export function RevokeApiKeyDialog({
  name,
  open,
  disabled,
  pending = false,
  onCancel,
  onConfirm,
  restoreFocus,
}: RevokeApiKeyDialogProps) {
  const { t } = useI18n();
  const restricted = useIsFieldRestricted("integrations");
  const keyRestricted = useIsFieldRestricted("apikeys");

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !pending) onCancel();
      }}
    >
      <AlertDialogContent
        className="grid-cols-1"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          restoreFocus();
        }}
      >
        <AlertDialogHeader className="min-w-0">
          <AlertDialogTitle>{t("apikeys.revokeConfirmTitle")}</AlertDialogTitle>
          <AlertDialogDescription>
            {!restricted("name") && !keyRestricted("name") && !!name.trim() && (
              <bdi className="mb-2 block font-semibold text-nx-ink [overflow-wrap:anywhere]">
                {name}
              </bdi>
            )}
            {t("apikeys.revokeConfirmDesc")}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>{t("common.cancel")}</AlertDialogCancel>
          <AlertDialogAction
            disabled={pending || disabled}
            onClick={(event) => {
              event.preventDefault();
              onConfirm();
            }}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {t("apikeys.revoke")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
