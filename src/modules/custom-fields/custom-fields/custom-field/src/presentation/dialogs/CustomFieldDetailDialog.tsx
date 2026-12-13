"use client";

import React from "react";
import { Pencil } from "lucide-react";
import { Button } from "@core/ui/button";
import { Dialog, DialogContent, DialogFooter } from "@core/ui/dialog";
import { Skeleton } from "@core/ui/skeleton";
import { ScrollArea } from "@core/ui/scroll-area";
import { ErrorMessage } from "@core/ui/error-message";
import type { CustomField } from "../../domain/entities/CustomField";
import { useCustomFieldDetailDialogViewModel } from "../viewmodels/useCustomFieldDetailDialogViewModel";
import { DetailHeader } from "./detail/DetailHeader";
import { DetailGeneralSection } from "./detail/DetailGeneralSection";
import { DetailValidationSection } from "./detail/DetailValidationSection";
import { DetailOptionsSection } from "./detail/DetailOptionsSection";
import { DetailGovernanceSection } from "./detail/DetailGovernanceSection";
import { DetailAuditSection } from "./detail/DetailAuditSection";

/**
 * Documentation for module export
 */
export interface CustomFieldDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  fieldId: string | null;
  /** Optional fallback display label before detail resolves */
  fieldLabel?: string;
  /** Called when user clicks "Edit" from within the dialog */
  onEdit?: (field: CustomField) => void;
  /** Can the current caller edit this field (permission & scope check) */
  canEdit?: boolean;
}

/**
 * CustomFieldDetailDialog -- Comprehensive read-only inspector for custom field definitions.
 * Provides operators and administrators with a structured view of configuration,
 * behavioral rules, allowed options, data classification, and audit timestamps.
 */
export function CustomFieldDetailDialog({
  open,
  onOpenChange,
  fieldId,
  fieldLabel,
  onEdit,
  canEdit = false,
}: CustomFieldDetailDialogProps): React.ReactElement {
  const {
    t,
    direction,
    field,
    isFieldLoading,
    isFieldError,
    refetchField,
    entityTypeDisplayName,
    fieldGroupName,
    optionsList,
    valueTypeMeta,
    valueTypeDisplayName,
    validatorDisplayName,
    sensitivityBadgeVariant,
    sensitivityDisplayName,
    formatDate,
    hasOptions,
    hasPlaceholder,
    isReferenceType,
    referenceTargetDisplayName,
  } = useCustomFieldDetailDialogViewModel({ open, fieldId });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-hidden p-0">
        <DetailHeader
          field={field}
          fieldLabel={fieldLabel}
          valueTypeMeta={valueTypeMeta}
          valueTypeDisplayName={valueTypeDisplayName}
          sensitivityBadgeVariant={sensitivityBadgeVariant}
          sensitivityDisplayName={sensitivityDisplayName}
        />

        {isFieldLoading ? (
          <div className="space-y-4 p-6" role="status" aria-label={t("common.loading")}>
            <Skeleton className="h-8 w-3/4" />
            <div className="grid grid-cols-2 gap-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : isFieldError ? (
          <div className="p-6">
            <ErrorMessage
              message={t("customField.details.loadFailed")}
              onRetry={() => refetchField()}
            />
          </div>
        ) : field ? (
          <ScrollArea className="max-h-[65vh] px-6 py-4" dir={direction}>
            <div className="space-y-6">
              <DetailGeneralSection
                field={field}
                entityTypeDisplayName={entityTypeDisplayName}
                fieldGroupName={fieldGroupName}
              />

              <DetailValidationSection
                field={field}
                valueTypeDisplayName={valueTypeDisplayName}
                valueTypeMeta={valueTypeMeta}
                hasPlaceholder={hasPlaceholder}
                isReferenceType={isReferenceType}
                referenceTargetDisplayName={referenceTargetDisplayName}
                validatorDisplayName={validatorDisplayName}
              />

              {hasOptions && <DetailOptionsSection optionsList={optionsList} />}

              <DetailGovernanceSection
                sensitivityBadgeVariant={sensitivityBadgeVariant}
                sensitivityDisplayName={sensitivityDisplayName}
                isExportable={field.isExportable}
              />

              <DetailAuditSection
                createdAt={field.createdAt}
                modifiedAt={field.modifiedAt}
                formatDate={formatDate}
              />
            </div>
          </ScrollArea>
        ) : null}

        <DialogFooter className="border-t bg-muted/20 px-6 py-3.5">
          <div className="flex w-full items-center justify-between gap-2">
            <div>
              {canEdit && field && onEdit && (
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => {
                    onOpenChange(false);
                    onEdit(field);
                  }}
                >
                  <Pencil className="me-1.5 h-3.5 w-3.5" />
                  {t("common.edit")}
                </Button>
              )}
            </div>
            <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
              {t("common.close")}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
