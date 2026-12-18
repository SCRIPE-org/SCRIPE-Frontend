/* eslint-disable unused-imports/no-unused-vars */
/**
 * Add Members Dialog
 *
 * Multi-select dialog to add admins to a user group.
 * Fetches available admins, filters out existing members, and calls addMembers.
 */
"use client";

import { useId, useState, useMemo } from "react";
import { useSudoStore } from "@core/store/useSudoStore";
import { Button } from "@core/ui/button";
import { Label } from "@core/ui/label";
import { GenericModal } from "@core/crud/components/generic-modal";
import { GenericSelect, type GenericSelectOption } from "@core/crud/components/generic-select";
import { LoadingRegion } from "@core/ui/loading-region";
import { FormSkeleton } from "@core/ui/skeleton-composites";
import { Users } from "lucide-react";
import { useAddMembersViewModel } from "../viewmodels/useAddMembersViewModel";

interface AddMembersDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  groupId: string;
  existingMemberIds: string[];
  onSubmit: (adminIds: string[]) => Promise<unknown> | void;
  isSubmitting?: boolean;
  tenantId?: string;
}

/**
 * Presentation UI component rendering the add members dialog.
 * Arranges layout boundaries and accessibility targets (WCAG, tab index) using the core design library (@core/ui/*).
 */
export function AddMembersDialog({
  open,
  onOpenChange,
  groupId,
  existingMemberIds,
  onSubmit,
  isSubmitting,
  tenantId,
}: AddMembersDialogProps) {
  const { t, language, adminsData, isLoading } = useAddMembersViewModel({
    groupId,
    tenantId,
    open,
  });
  const selectMembersLabelId = useId();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [prevOpen, setPrevOpen] = useState(open);

  if (open !== prevOpen) {
    setPrevOpen(open);
    if (!open) {
      setSelectedIds([]);
    }
  }

  // Filter out existing members
  const adminOptions: GenericSelectOption[] = useMemo(() => {
    const existingSet = new Set(existingMemberIds);
    return (adminsData?.items ?? [])
      .filter((admin) => !existingSet.has(admin.id))
      .map((admin) => ({
        value: admin.id,
        label: `${admin.firstName} ${admin.lastName}`,
        description: admin.email || admin.username,
      }));
  }, [adminsData, existingMemberIds]);

  const handleSave = async () => {
    if (selectedIds.length === 0) return;
    try {
      await onSubmit(selectedIds);
      setSelectedIds([]);
    } catch {
      // ViewModel surfaces error or Sudo cancellation feedback; keep dialog and selection open.
    }
  };

  const handleClose = (v: boolean) => {
    if (!v && useSudoStore.getState().modalOpen) {
      return;
    }
    if (!v) setSelectedIds([]);
    onOpenChange(v);
  };

  return (
    <GenericModal
      open={open}
      onOpenChange={handleClose}
      title={t("userGroups.membersTab.addMembers")}
      description={t("userGroups.membersTab.addMembersDesc")}
      size="md"
    >
      <div className="space-y-4 py-2">
        {isLoading ? (
          <LoadingRegion loading={true}>
            <FormSkeleton fields={2} columns={1} showActions={false} />
          </LoadingRegion>
        ) : (
          <div className="space-y-2">
            <Label id={selectMembersLabelId} className="flex items-center gap-2">
              <Users className="h-4 w-4" aria-hidden="true" />
              {t("userGroups.membersTab.selectMembers")} *
            </Label>
            <GenericSelect
              aria-labelledby={selectMembersLabelId}
              options={adminOptions}
              value={selectedIds}
              onValueChange={(val: string | string[]) =>
                setSelectedIds(Array.isArray(val) ? val : [val])
              }
              placeholder={t("userGroups.membersTab.selectMembersPlaceholder")}
              type="multi"
            />
            {adminOptions.length === 0 && (
              <p className="text-xs text-nx-ink-3">
                {t("userGroups.membersTab.allAdminsAssigned")}
              </p>
            )}
          </div>
        )}

        <div className="mt-4 flex justify-end gap-2 border-t border-nx-line pt-4">
          <Button variant="outline" onClick={() => handleClose(false)} disabled={isSubmitting}>
            {t("common.cancel")}
          </Button>
          <Button
            onClick={handleSave}
            loading={isSubmitting}
            disabled={isLoading || selectedIds.length === 0}
          >
            {t("userGroups.membersTab.addSelected")}
          </Button>
        </div>
      </div>
    </GenericModal>
  );
}
