"use client";

import { useRef } from "react";
import { useConfirmedAction, type ConfirmedActionOptions } from "@core/hooks/use-confirmed-action";
import { useI18n } from "@core/providers/i18n-provider";
import { RecordActionMenu } from "@core/record-experience/RecordActionMenu";
import type { ApiKey } from "../../domain/entities/ApiKey";
import { RevokeApiKeyDialog } from "./RevokeApiKeyDialog";

interface ApiKeyRowActionsProps {
  item: ApiKey;
  canView: boolean;
  canEdit?: boolean;
  canRevoke: boolean;
  blocked: boolean;
  onView: (item: ApiKey) => void;
  onEdit?: (item: ApiKey) => void;
  onRevoke: (item: ApiKey) => Promise<void>;
}

export function ApiKeyRowActions({
  item,
  canView,
  canEdit = false,
  canRevoke,
  blocked,
  onView,
  onEdit,
  onRevoke,
}: ApiKeyRowActionsProps) {
  const { t } = useI18n();
  const trigger = useRef<HTMLButtonElement>(null);
  const confirmation = useConfirmedAction<ConfirmedActionOptions & { target: ApiKey }>();
  const available = canRevoke && item.status === "active";
  return (
    <>
      <RecordActionMenu
        record={item}
        triggerRef={trigger}
        canView={canView}
        canEdit={canEdit && Boolean(onEdit)}
        onViewDetails={onView}
        onEdit={onEdit}
        actions={[
          {
            id: "revoke-api-key",
            label: t("apikeys.revoke"),
            kind: "destructive",
            icon: "Ban",
            authorized: available,
            eligible: !blocked && !confirmation.isPending,
            ineligibleReason: t("apikeys.revokeUnavailable"),
            onExecute: (target) =>
              confirmation.requestConfirmation(() => onRevoke(target), { target }),
          },
        ]}
      />
      <RevokeApiKeyDialog
        name={item.name}
        open={available && confirmation.isOpen && confirmation.options.target === item}
        disabled={blocked}
        pending={confirmation.isPending}
        onCancel={confirmation.cancel}
        onConfirm={confirmation.execute}
        restoreFocus={() => trigger.current?.focus()}
      />
    </>
  );
}
