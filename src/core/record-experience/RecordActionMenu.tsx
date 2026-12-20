"use client";

/**
 * RecordActionMenu & RecordActionBar — Binding Amendment A Semantic Actions (`SCRIPE-820`).
 *
 * Enforces Founder-approved `V07.1 S05 + Binding Amendment A` (`S05-DEC-01 / S05-DEC-06`):
 *  - Exposes ONE semantic `View details` action (`Eye`) wired to the exact same handler as primary
 *    row/name/card activation, ONE supported `Edit` action (`Pencil` — never Users icon), and
 *    authorized domain actions ONLY.
 *  - Structurally strips and prohibits ALL presentation-mode choices (`Full Page`, `Side Sheet`,
 *    `Split View`, `Expanded Row`, `Dialog`) from row/record/card/context/bulk action menus.
 *  - Omits unauthorized (`authorized === false`) actions completely from DOM (zero disabled teasers);
 *    renders temporarily ineligible (`eligible === false`) actions with dedicated disabled tokens
 *    and accessible `ineligibleReason` linked via `aria-describedby`.
 *  - Enforces `<= 1` primary CTA per inline `<RecordActionBar>` and accessible `@core/ui/confirmation-dialog`
 *    confirmation (`0` native browser `window.confirm()`).
 */

import React, { useId, useState } from "react";
import { Eye, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { Button } from "@core/ui/button";
import { ConfirmationDialog } from "@core/ui/confirmation-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@core/ui/dropdown-menu";
import { DynamicIcon } from "@core/ui/layout/shared/dynamic-icon";
import { useI18n } from "@core/providers/i18n-provider";
import { cn } from "@core/common/utils";
import { sanitizeAmendmentAActions } from "./record-presentation-preferences";
import type { RecordActionDescriptor } from "./types";
import styles from "./record-experience.module.css";

function renderActionIcon<TRecord>(action: RecordActionDescriptor<TRecord>) {
  if (action.kind === "view-details") {
    return <Eye className="me-2 h-4 w-4 shrink-0" aria-hidden="true" />;
  }
  if (action.kind === "edit") {
    return <Pencil className="me-2 h-4 w-4 shrink-0" aria-hidden="true" />;
  }
  if (action.kind === "destructive" && !action.icon) {
    return <Trash2 className="me-2 h-4 w-4 shrink-0" aria-hidden="true" />;
  }
  if (action.icon) {
    return <DynamicIcon name={action.icon} className="me-2 h-4 w-4 shrink-0" />;
  }
  return null;
}

export interface RecordActionMenuProps<TRecord> {
  record: TRecord;
  /** Primary semantic View details handler — MUST match primary row/name/card activation. */
  onViewDetails?: (record: TRecord) => void;
  /** Semantic Edit handler (omitted automatically when `!canEdit` or undefined). */
  onEdit?: (record: TRecord) => void;
  canView?: boolean;
  canEdit?: boolean;
  editEligible?: boolean;
  editIneligibleReason?: string;
  /** Additional domain-specific actions (presentation modes are stripped automatically). */
  actions?: readonly RecordActionDescriptor<TRecord>[];
  triggerLabel?: string;
  triggerRef?: React.Ref<HTMLButtonElement>;
  "data-testid"?: string;
}

export function RecordActionMenu<TRecord>({
  record,
  onViewDetails,
  onEdit,
  canView = true,
  canEdit = true,
  editEligible = true,
  editIneligibleReason,
  actions = [],
  triggerLabel,
  triggerRef,
  "data-testid": testId = "record-action-menu-trigger",
}: RecordActionMenuProps<TRecord>) {
  const { t, direction } = useI18n();
  const baseId = useId();
  const [pendingConfirm, setPendingConfirm] = useState<{
    action: RecordActionDescriptor<TRecord>;
    targetRecord: TRecord;
  } | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const builtInActions: RecordActionDescriptor<TRecord>[] = [];
  if (onViewDetails && canView) {
    builtInActions.push({
      id: "view-details",
      label: t("recordExperience.actions.viewDetails"),
      kind: "view-details",
      authorized: true,
      eligible: true,
      onExecute: onViewDetails,
    });
  }
  if (onEdit && canEdit) {
    builtInActions.push({
      id: "edit-record",
      label: t("recordExperience.actions.edit"),
      kind: "edit",
      authorized: true,
      eligible: editEligible,
      ineligibleReason: editIneligibleReason,
      onExecute: onEdit,
    });
  }

  const sanitized = sanitizeAmendmentAActions([...builtInActions, ...actions]);
  if (sanitized.length === 0) return null;

  const standardActions = sanitized.filter((a) => a.kind !== "destructive");
  const destructiveActions = sanitized.filter((a) => a.kind === "destructive");

  const triggerAction = (action: RecordActionDescriptor<TRecord>) => {
    if (action.eligible === false) return;
    if (action.requiresConfirmation) {
      setPendingConfirm({ action, targetRecord: record });
      return;
    }
    void action.onExecute(record);
  };

  const ineligibleDescriptions = sanitized.filter(
    (a) => a.eligible === false && Boolean(a.ineligibleReason),
  );

  return (
    <>
      {/* Render sr-only aria-describedby targets outside role="menu" for strict aria-required-children */}
      {ineligibleDescriptions.map((action) => (
        <span key={action.id} id={`${baseId}-reason-${action.id}`} className="sr-only">
          {action.ineligibleReason}
        </span>
      ))}

      <DropdownMenu dir={direction}>
        <DropdownMenuTrigger asChild>
          <Button
            ref={triggerRef}
            type="button"
            variant="ghost"
            size="icon"
            aria-label={triggerLabel ?? t("recordExperience.actions.openMenu")}
            data-testid={testId}
            className={cn("h-9 w-9", styles.controlBtn)}
          >
            <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent
          align="end"
          sideOffset={6}
          data-testid="record-action-menu-content"
          className="min-w-48"
        >
          {standardActions.map((action) => {
            const isIneligible = action.eligible === false;
            const reasonId = `${baseId}-reason-${action.id}`;
            return (
              <DropdownMenuItem
                key={action.id}
                disabled={isIneligible}
                aria-describedby={isIneligible && action.ineligibleReason ? reasonId : undefined}
                data-action-kind={action.kind}
                data-testid={`record-action-${action.id}`}
                onSelect={() => triggerAction(action)}
                className={cn(
                  "[@media(max-width:1180px)]:min-h-[44px] [@media(hover:none)_and_(pointer:coarse)]:min-h-[44px]",
                  isIneligible && styles.disabledActionItem,
                )}
              >
                {renderActionIcon(action)}
                <span className="min-w-0 flex-1 truncate">{action.label}</span>
              </DropdownMenuItem>
            );
          })}

          {standardActions.length > 0 && destructiveActions.length > 0 && <DropdownMenuSeparator />}

          {destructiveActions.map((action) => {
            const isIneligible = action.eligible === false;
            const reasonId = `${baseId}-reason-${action.id}`;
            return (
              <DropdownMenuItem
                key={action.id}
                disabled={isIneligible}
                aria-describedby={isIneligible && action.ineligibleReason ? reasonId : undefined}
                data-action-kind={action.kind}
                data-testid={`record-action-${action.id}`}
                onSelect={() => triggerAction(action)}
                className={cn(
                  "text-nx-danger focus:text-nx-danger [@media(max-width:1180px)]:min-h-[44px] [@media(hover:none)_and_(pointer:coarse)]:min-h-[44px]",
                  isIneligible && styles.disabledActionItem,
                )}
              >
                {renderActionIcon(action)}
                <span className="min-w-0 flex-1 truncate">{action.label}</span>
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>

      {pendingConfirm && (
        <ConfirmationDialog
          open
          onOpenChange={(open) => {
            if (!open && !confirmBusy) setPendingConfirm(null);
          }}
          variant={pendingConfirm.action.kind === "destructive" ? "destructive" : "warning"}
          title={pendingConfirm.action.confirmationTitle ?? pendingConfirm.action.label}
          description={
            pendingConfirm.action.confirmationDescription ??
            t("recordExperience.actions.confirmActionDescription")
          }
          confirmText={pendingConfirm.action.label}
          cancelText={t("common.cancel")}
          isLoading={confirmBusy}
          preventAutoClose
          dir={direction}
          onConfirm={async () => {
            const { action, targetRecord } = pendingConfirm;
            setConfirmBusy(true);
            try {
              await action.onExecute(targetRecord);
              setPendingConfirm(null);
            } finally {
              setConfirmBusy(false);
            }
          }}
        />
      )}
    </>
  );
}

export interface RecordActionBarProps<TRecord> {
  record: TRecord;
  actions: readonly RecordActionDescriptor<TRecord>[];
  /** Maximum inline visible actions before overflowing into the semantic menu (default: 2). */
  maxInline?: number;
  className?: string;
}

/**
 * Header / surface inline action bar enforcing:
 *  - Strict Amendment A action sanitization (zero presentation-mode buttons).
 *  - `<= 1` primary Signal Lime CTA per bar (`UX-V07-04`).
 *  - Overflow domain actions cleanly tucked into `<RecordActionMenu>`.
 */
export function RecordActionBar<TRecord>({
  record,
  actions,
  maxInline = 2,
  className,
}: RecordActionBarProps<TRecord>) {
  const { t, direction } = useI18n();
  const baseId = useId();
  const [pendingConfirm, setPendingConfirm] = useState<{
    action: RecordActionDescriptor<TRecord>;
    targetRecord: TRecord;
  } | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const sanitized = sanitizeAmendmentAActions(actions);
  if (sanitized.length === 0) return null;

  const nonDestructive = sanitized.filter((a) => a.kind !== "destructive");
  const destructive = sanitized.filter((a) => a.kind === "destructive");
  const inlineActions = nonDestructive.slice(0, maxInline);
  const overflowActions = [...nonDestructive.slice(maxInline), ...destructive];

  // Guarantee <= 1 primary CTA across the inline action bar
  const primaryId =
    inlineActions.find((a) => a.primary && a.eligible !== false)?.id ??
    inlineActions.find((a) => a.kind === "workflow" && a.eligible !== false)?.id ??
    inlineActions[0]?.id;

  const handlePress = (action: RecordActionDescriptor<TRecord>) => {
    if (action.eligible === false) return;
    if (action.requiresConfirmation) {
      setPendingConfirm({ action, targetRecord: record });
      return;
    }
    void action.onExecute(record);
  };

  return (
    <div data-testid="record-action-bar" className={cn(styles.actionBar, className)}>
      {inlineActions.map((action) => {
        const isPrimary = action.id === primaryId;
        const isIneligible = action.eligible === false;
        const reasonId = `${baseId}-bar-reason-${action.id}`;

        return (
          <React.Fragment key={action.id}>
            <Button
              type="button"
              size="sm"
              variant={isPrimary ? "default" : "outline"}
              disabled={isIneligible}
              aria-describedby={isIneligible && action.ineligibleReason ? reasonId : undefined}
              data-primary-cta={isPrimary ? "true" : "false"}
              data-action-kind={action.kind}
              data-testid={`record-bar-action-${action.id}`}
              onClick={() => handlePress(action)}
              className={cn(
                styles.controlBtn,
                isPrimary && !isIneligible && styles.primaryCta,
                isIneligible && styles.disabledActionItem,
              )}
            >
              {renderActionIcon(action)}
              <span>{action.label}</span>
            </Button>
            {isIneligible && action.ineligibleReason && (
              <span id={reasonId} className="sr-only">
                {action.ineligibleReason}
              </span>
            )}
          </React.Fragment>
        );
      })}

      {overflowActions.length > 0 && (
        <RecordActionMenu
          record={record}
          actions={overflowActions}
          canView={false}
          canEdit={false}
          data-testid="record-action-bar-overflow"
        />
      )}

      {pendingConfirm && (
        <ConfirmationDialog
          open
          onOpenChange={(open) => {
            if (!open && !confirmBusy) setPendingConfirm(null);
          }}
          variant={pendingConfirm.action.kind === "destructive" ? "destructive" : "warning"}
          title={pendingConfirm.action.confirmationTitle ?? pendingConfirm.action.label}
          description={
            pendingConfirm.action.confirmationDescription ??
            t("recordExperience.actions.confirmActionDescription")
          }
          confirmText={pendingConfirm.action.label}
          cancelText={t("common.cancel")}
          isLoading={confirmBusy}
          preventAutoClose
          dir={direction}
          onConfirm={async () => {
            const { action, targetRecord } = pendingConfirm;
            setConfirmBusy(true);
            try {
              await action.onExecute(targetRecord);
              setPendingConfirm(null);
            } finally {
              setConfirmBusy(false);
            }
          }}
        />
      )}
    </div>
  );
}
