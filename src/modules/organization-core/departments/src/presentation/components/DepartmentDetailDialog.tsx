"use client";

import React from "react";
import { Building2, Edit3, GitBranch } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@core/ui/dialog";
import { Button } from "@core/ui/button";
import { Badge } from "@core/ui/badge";
import { Skeleton } from "@core/ui/skeleton";
import { useI18n } from "@core/providers/i18n-provider";
import { resolveIntlLocale } from "@core/common/utils";
import type { Department } from "../../domain/entities/Department";

interface DepartmentDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  department: Department | null;
  isLoading: boolean;
  canEdit: boolean;
  onEdit: (department: Department) => void;
}

export function DepartmentDetailDialog({
  open,
  onOpenChange,
  department,
  isLoading,
  canEdit,
  onEdit,
}: DepartmentDetailDialogProps) {
  const { t, language } = useI18n();
  const locale = resolveIntlLocale(language);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg border-nx-line bg-nx-surface text-nx-ink">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-nx-ink">
            {t("departments.detailTitle")}
          </DialogTitle>
          {department && (
            <DialogDescription className="text-sm text-nx-ink-3">
              {department.displayName(language)}
            </DialogDescription>
          )}
        </DialogHeader>

        {isLoading && !department ? (
          <div className="space-y-3 py-2">
            <Skeleton className="h-8 w-full bg-nx-raised" />
            <Skeleton className="h-8 w-full bg-nx-raised" />
            <Skeleton className="h-16 w-full bg-nx-raised" />
          </div>
        ) : department ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-lg border border-nx-line bg-nx-raised/40 p-3">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-nx-ink-3">
                  {t("departments.fields.code")}
                </span>
                <p className="mt-0.5 font-mono text-sm font-bold text-nx-ink" dir="ltr">
                  {department.code || t("departments.unassigned")}
                </p>
              </div>
              {department.isActive ? (
                <Badge className="border-success/20 bg-success/10 text-success">
                  {t("departments.statusActive")}
                </Badge>
              ) : (
                <Badge className="border-nx-line bg-nx-raised text-nx-ink-3">
                  {t("departments.statusInactive")}
                </Badge>
              )}
            </div>

            <div className="divide-y divide-nx-line text-sm">
              <div className="flex items-center justify-between py-2.5 gap-4">
                <span className="text-nx-ink-3">{t("departments.fields.nameEn")}</span>
                <span className="font-medium text-nx-ink text-end" dir="ltr">
                  {department.nameEn || department.name || t("departments.unassigned")}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5 gap-4">
                <span className="text-nx-ink-3">{t("departments.fields.nameAr")}</span>
                <span className="font-medium text-nx-ink text-end" dir="rtl">
                  {department.nameAr || t("departments.unassigned")}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5 gap-4">
                <span className="text-nx-ink-3">{t("departments.fields.branch")}</span>
                <span className="font-medium text-nx-ink flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5 text-nx-ink-3" />
                  {department.branchName || department.branchId || t("departments.unassigned")}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5 gap-4">
                <span className="text-nx-ink-3">{t("departments.fields.parentDepartment")}</span>
                <span className="font-medium text-nx-ink flex items-center gap-1.5">
                  <GitBranch className="h-3.5 w-3.5 text-nx-ink-3" />
                  {department.parentDepartmentName || t("departments.noParent")}
                </span>
              </div>
              {department.description && (
                <div className="py-2.5 space-y-1">
                  <span className="text-nx-ink-3 block">{t("departments.fields.description")}</span>
                  <p className="text-sm text-nx-ink-2 whitespace-pre-wrap" dir="auto">
                    {department.description}
                  </p>
                </div>
              )}
              {(department.createdAt || department.modifiedAt) && (
                <div className="py-2.5 flex flex-wrap gap-4 text-xs text-nx-ink-3">
                  {department.createdAt && (
                    <span dir="ltr">
                      {t("departments.fields.createdAt")}:{" "}
                      {new Date(department.createdAt).toLocaleDateString(locale)}
                    </span>
                  )}
                  {department.modifiedAt && (
                    <span dir="ltr">
                      {t("departments.fields.modifiedAt")}:{" "}
                      {new Date(department.modifiedAt).toLocaleDateString(locale)}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        ) : null}

        <DialogFooter className="flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="border-nx-line text-nx-ink hover:bg-nx-raised"
          >
            {t("departments.close")}
          </Button>
          {canEdit && department && (
            <Button
              type="button"
              onClick={() => {
                onOpenChange(false);
                onEdit(department);
              }}
              className="bg-primary text-nx-on-fill font-medium hover:bg-primary/90 gap-1.5"
            >
              <Edit3 className="h-4 w-4" />
              {t("departments.edit")}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
