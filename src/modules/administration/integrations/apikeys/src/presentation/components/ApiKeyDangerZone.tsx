"use client";

import { useIsApiKeyFieldRestricted } from "../viewmodels/useApiKeyRestrictedFields";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@core/ui/card";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@core/ui/alert-dialog";
import { ShieldAlert, Trash2, Ban } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import type { ApiKeyDetail } from "../../domain/entities/ApiKeyDetail";

interface ApiKeyDangerZoneProps {
  detail: ApiKeyDetail;
  onRevoke: () => void;
  onDeletePermanently: () => void;
  busy: boolean;
  /** Gates the Revoke section — mirrors the backend's apikeys.delete requirement (Revoke is a DELETE-verb endpoint). */
  canRevoke: boolean;
  /** Gates the Permanent Delete section — mirrors the backend's apikeys.delete requirement. */
  canDeletePermanently: boolean;
}

/** Only prompt for a name that the operator is permitted to see. */
export function ApiKeyDangerZone({
  detail,
  onRevoke,
  onDeletePermanently,
  busy,
  canRevoke,
  canDeletePermanently,
}: ApiKeyDangerZoneProps) {
  const { t } = useI18n();
  const [removalFor, setRemovalFor] = useState<typeof detail | null>(null);
  const [confirmName, setConfirmName] = useState("");
  if (removalFor && removalFor !== detail) {
    setRemovalFor(null);
    setConfirmName("");
  }

  const restricted = useIsApiKeyFieldRestricted();
  const allowRemoval = canDeletePermanently && !restricted("name") && Boolean(detail.name?.trim());
  const allowRevoke = canRevoke && detail.status === "active";
  if (!allowRevoke && !allowRemoval) return null;

  return (
    <Card className="gap-0 border-nx-line bg-nx-surface">
      <CardHeader className="border-b border-nx-line px-4 py-3 sm:px-5">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold text-nx-ink">
          <ShieldAlert
            aria-hidden
            className="size-4 shrink-0 text-destructive"
            strokeWidth={1.75}
          />
          {t("apikeys.dangerZone.title")}
        </CardTitle>
      </CardHeader>
      <CardContent className="grid gap-x-6 divide-y divide-nx-line px-5 pb-2 xl:grid-cols-2 xl:divide-x xl:divide-y-0">
        {allowRevoke && (
          <div className="flex flex-col items-start justify-between gap-3 py-3 sm:flex-row sm:items-center xl:pe-4 xl:only:col-span-full">
            <div>
              <p className="text-sm font-medium">{t("apikeys.dangerZone.revokeTitle")}</p>
              <p className="mt-1 text-sm text-nx-ink-2">{t("apikeys.dangerZone.revokeDesc")}</p>
            </div>
            <Button
              type="button"
              variant="outline"
              className="shrink-0 gap-2 border-destructive/40 text-destructive hover:bg-destructive/10"
              disabled={busy}
              onClick={onRevoke}
            >
              <Ban className="size-4" aria-hidden />
              {t("apikeys.revoke")}
            </Button>
          </div>
        )}
        {allowRemoval && (
          <div className="flex flex-col items-start justify-between gap-3 py-3 sm:flex-row sm:items-center xl:pe-4 xl:only:col-span-full">
            <div>
              <p className="text-sm font-medium">{t("apikeys.dangerZone.deleteTitle")}</p>
              <p className="mt-1 text-sm text-nx-ink-2">{t("apikeys.dangerZone.deleteDesc")}</p>
            </div>
            <AlertDialog
              open={removalFor === detail}
              onOpenChange={(open) => {
                setRemovalFor(open ? detail : null);
                if (!open) setConfirmName("");
              }}
            >
              <AlertDialogTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  className="shrink-0 gap-2 border-destructive/40 text-destructive hover:bg-destructive/10"
                >
                  <Trash2 className="size-4" aria-hidden />
                  {t("apikeys.dangerZone.deleteBtn")}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>{t("apikeys.dangerZone.deleteConfirmTitle")}</AlertDialogTitle>
                  <AlertDialogDescription>
                    {t("apikeys.dangerZone.deleteConfirmDesc")}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <div className="space-y-2">
                  <Label htmlFor="confirm-delete" className="flex flex-wrap gap-1">
                    {t("apikeys.dangerZone.typeToConfirm")}
                    <bdi className="font-semibold [overflow-wrap:anywhere]">{detail.name}</bdi>
                  </Label>
                  <Input
                    id="confirm-delete"
                    value={confirmName}
                    autoComplete="off"
                    onChange={(e) => setConfirmName(e.target.value)}
                  />
                </div>
                <AlertDialogFooter>
                  <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={onDeletePermanently}
                    disabled={busy || removalFor !== detail || confirmName !== detail.name}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    {t("apikeys.dangerZone.deleteBtn")}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
