"use client";

import { useId, useState } from "react";
import { CheckCircle, Play, XCircle } from "lucide-react";
import { stripHtmlTags } from "@core/common/sanitize";
import { useConfirmedAction } from "@core/hooks/use-confirmed-action";
import { Button } from "@core/ui/button";
import { ConfirmationDialog } from "@core/ui/confirmation-dialog";
import { Label } from "@core/ui/label";
import { Textarea } from "@core/ui/textarea";
import type { SessionAction, TrainingSession } from "../../domain/entities/TrainingSession";
import { useSessionsCopy, type SessionCopyKey } from "../viewmodels/useSessionsCopy";
import { sessionErrorKey, useTransitionSession } from "../viewmodels/useSessionsViewModel";
import { SessionFailure } from "./SessionPrimitives";

const actionIcons = { start: Play, complete: CheckCircle, cancel: XCircle } as const;
const successNotice = { start: "started", complete: "completed", cancel: "cancelled" } as const;
const intros = { start: "startIntro", complete: "completeIntro", cancel: "cancelIntro" } as const;

export function SessionTransitionDialog({
  session,
  action,
  onSaved,
  onReload,
}: {
  session: TrainingSession;
  action: SessionAction;
  onSaved: (notice: SessionCopyKey) => void;
  onReload: () => void;
}) {
  const { copy, direction } = useSessionsCopy();
  const confirmed = useConfirmedAction();
  const [reason, setReason] = useState("");
  const [missingReason, setMissingReason] = useState(false);
  const reasonId = useId();
  const mutation = useTransitionSession(session, action);

  const Icon = actionIcons[action];
  const error = mutation.error ? sessionErrorKey(mutation.error, "transition") : null;
  const cleanReason = stripHtmlTags(reason).trim();

  const handleOpen = () => {
    setReason("");
    setMissingReason(false);
    mutation.reset();
    confirmed.requestConfirmation(
      async () => {
        if (action === "cancel" && !cleanReason) {
          setMissingReason(true);
          throw new Error("REASON_REQUIRED");
        }
        await mutation.mutateAsync(action === "cancel" ? cleanReason : undefined);
        onSaved(successNotice[action]);
      },
      {
        title:
          action === "complete"
            ? copy("completeConfirmTitle")
            : action === "cancel"
              ? copy("cancelConfirmTitle")
              : copy(action),
        description:
          action === "complete"
            ? copy("completeConfirmDesc")
            : action === "cancel"
              ? copy("cancelConfirmDesc")
              : copy(intros[action]),
        variant: action === "cancel" ? "destructive" : "default",
        confirmButtonText: copy(action),
      },
    );
  };

  const handleConfirm = async () => {
    if (action === "cancel" && !stripHtmlTags(reason).trim()) {
      setMissingReason(true);
      return;
    }
    await confirmed.execute();
  };

  return (
    <>
      <Button
        type="button"
        className="min-h-11 gap-2"
        variant={action === "cancel" ? "outline" : "default"}
        onClick={handleOpen}
      >
        <Icon className="size-4" aria-hidden="true" />
        <span>{copy(action)}</span>
      </Button>

      <ConfirmationDialog
        open={confirmed.isOpen}
        onOpenChange={(open) => {
          if (!open && !mutation.isPending) confirmed.cancel();
        }}
        dir={direction}
        title={confirmed.options.title ?? copy(action)}
        description={confirmed.options.description ?? copy(intros[action])}
        confirmText={copy(mutation.isPending ? "saving" : action)}
        cancelText={copy("close")}
        variant={action === "cancel" ? "destructive" : "default"}
        isLoading={confirmed.isPending || mutation.isPending}
        disableConfirm={error === "conflict" || (action === "cancel" && !cleanReason)}
        preventAutoClose
        onConfirm={handleConfirm}
        onCancel={confirmed.cancel}
      >
        <div className="space-y-3 text-start">
          {action === "cancel" && (
            <div className="space-y-1.5">
              <Label htmlFor={reasonId}>{copy("reason")}</Label>
              <Textarea
                id={reasonId}
                required
                aria-invalid={missingReason}
                disabled={mutation.isPending}
                rows={3}
                maxLength={500}
                value={reason}
                onChange={(event) => {
                  setReason(event.target.value);
                  setMissingReason(false);
                }}
              />
            </div>
          )}
          {missingReason && <SessionFailure error="reasonRequired" copy={copy} />}
          {error && (
            <SessionFailure
              error={error}
              copy={copy}
              retry={
                error === "conflict"
                  ? () => {
                      confirmed.cancel();
                      onReload();
                    }
                  : undefined
              }
              retryLabel="reload"
            />
          )}
        </div>
      </ConfirmationDialog>
    </>
  );
}
