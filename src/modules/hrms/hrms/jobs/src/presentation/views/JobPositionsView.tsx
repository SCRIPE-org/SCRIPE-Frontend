"use client";

import React from "react";
import Link from "next/link";
import {
  Briefcase,
  Plus,
  Search,
  Edit2,
  Trash2,
  AlertCircle,
  Layers,
} from "lucide-react";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Badge } from "@core/ui/badge";
import { Card } from "@core/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@core/ui/dialog";
import { Textarea } from "@core/ui/textarea";
import { Checkbox } from "@core/ui/checkbox";
import { Skeleton } from "@core/ui/skeleton";
import { ConfirmationDialog } from "@core/ui/confirmation-dialog";
import { useI18n } from "@core/providers/i18n-provider";
import { useJobPositionsViewModel } from "../viewmodels/useJobPositionsViewModel";

export function JobPositionsView() {
  const { t } = useI18n();
  const vm = useJobPositionsViewModel();

  return (
    <div className="space-y-6">
      {/* 1. Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-nx-ink sm:text-3xl">
              {t("jobPositions.title")}
            </h1>
            <Badge className="border-nx-line bg-nx-raised text-nx-ink-2 font-mono text-xs">
              {t("jobPositions.tenantCatalog")}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-nx-ink-3">
            {t("jobPositions.description")}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link href="/hrms/job-grades">
            <Button
              variant="outline"
              className="border-nx-line text-nx-ink hover:border-nx-line-hi gap-2"
            >
              <Layers className="h-4 w-4" />
              {t("jobPositions.jobGradesLink")}
            </Button>
          </Link>
          <Button
            onClick={vm.openCreateModal}
            className="bg-primary text-nx-on-fill hover:bg-primary/90 font-medium gap-2"
          >
            <Plus className="h-4 w-4" />
            {t("jobPositions.addNew")}
          </Button>
        </div>
      </div>

      {/* 2. Search & Filter Bar */}
      <Card className="border-nx-line bg-nx-surface p-4 text-nx-ink">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-nx-ink-3" />
            <Input
              dir="auto"
              value={vm.search}
              onChange={(e) => vm.setSearch(e.target.value)}
              placeholder={t("jobPositions.searchPlaceholder")}
              className="ps-9 border-nx-line bg-nx-surface text-nx-ink focus:border-nx-line-hi"
            />
          </div>
        </div>
      </Card>

      {/* 3. Table / Content Slab */}
      <Card className="border-nx-line bg-nx-surface text-nx-ink overflow-hidden">
        {vm.isLoading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-12 w-full rounded bg-nx-raised" />
            ))}
          </div>
        ) : vm.error ? (
          <div className="p-8 text-center">
            <AlertCircle className="mx-auto h-8 w-8 text-destructive" />
            <p className="mt-2 text-sm text-destructive">{vm.error}</p>
          </div>
        ) : vm.items.length === 0 ? (
          <div className="p-12 text-center">
            <Briefcase className="mx-auto h-10 w-10 text-nx-ink-3" />
            <h3 className="mt-3 text-base font-semibold text-nx-ink">{t("jobPositions.noItems")}</h3>
            <p className="mt-1 text-sm text-nx-ink-3">
              {vm.search ? t("jobPositions.emptyFiltered") : t("jobPositions.emptyInitial")}
            </p>
            {!vm.search && (
              <Button
                onClick={vm.openCreateModal}
                className="mt-4 bg-primary text-nx-on-fill hover:bg-primary/90 font-medium gap-2"
              >
                <Plus className="h-4 w-4" />
                {t("jobPositions.addNew")}
              </Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start text-sm">
              <thead className="border-b border-nx-line bg-nx-raised/40 text-xs font-semibold uppercase tracking-wider text-nx-ink-3">
                <tr>
                  <th className="px-5 py-3.5">{t("jobPositions.fields.code")}</th>
                  <th className="px-5 py-3.5">{t("jobPositions.fields.title")}</th>
                  <th className="px-5 py-3.5">{t("jobPositions.fields.description")}</th>
                  <th className="px-5 py-3.5">{t("jobPositions.statusCol")}</th>
                  <th className="px-5 py-3.5 text-end">{t("jobPositions.actionsCol")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-nx-line">
                {vm.items.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-nx-raised/30 transition-colors"
                  >
                    <td className="px-5 py-4 font-mono font-medium text-primary">
                      {item.code}
                    </td>
                    <td className="px-5 py-4 font-medium text-nx-ink">
                      {item.title}
                    </td>
                    <td className="px-5 py-4 text-nx-ink-2 max-w-xs truncate">
                      {item.description || "—"}
                    </td>
                    <td className="px-5 py-4">
                      {item.isActive ? (
                        <Badge className="border-success/20 bg-success/10 text-success">
                          {t("jobPositions.activeStatus")}
                        </Badge>
                      ) : (
                        <Badge className="border-nx-line bg-nx-raised text-nx-ink-3">
                          {t("jobPositions.inactiveStatus")}
                        </Badge>
                      )}
                    </td>
                    <td className="px-5 py-4 text-end">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => vm.openEditModal(item)}
                          className="h-8 w-8 p-0 text-nx-ink-2 hover:text-nx-ink hover:bg-nx-raised"
                        >
                          <Edit2 className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => vm.setDeletingId(item.id)}
                          className="h-8 w-8 p-0 text-destructive/80 hover:text-destructive hover:bg-destructive/10"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* 4. Create / Edit Dialog */}
      <Dialog open={vm.isModalOpen} onOpenChange={vm.setIsModalOpen}>
        <DialogContent className="max-w-md border-nx-line bg-nx-surface text-nx-ink">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-nx-ink">
              {vm.editingItem ? t("jobPositions.editTitle") : t("jobPositions.addNew")}
            </DialogTitle>
          </DialogHeader>

          {vm.saveError && (
            <div className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{vm.saveError}</span>
            </div>
          )}

          <form onSubmit={vm.handleSave} className="space-y-4">
            <div>
              <Label className="text-xs font-medium text-nx-ink-2">{t("jobPositions.fields.code")} *</Label>
              <Input
                dir="ltr"
                value={vm.formData.code}
                onChange={(e) =>
                  vm.setFormData((prev) => ({ ...prev, code: e.target.value.toUpperCase() }))
                }
                disabled={!!vm.editingItem}
                placeholder="e.g. ENG-SR"
                required
                className="mt-1 font-mono border-nx-line bg-nx-surface text-nx-ink text-left"
              />
            </div>

            <div>
              <Label className="text-xs font-medium text-nx-ink-2">{t("jobPositions.fields.title")} *</Label>
              <Input
                dir="auto"
                value={vm.formData.title}
                onChange={(e) =>
                  vm.setFormData((prev) => ({ ...prev, title: e.target.value }))
                }
                placeholder="e.g. Senior Software Engineer"
                required
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
              />
            </div>

            <div>
              <Label className="text-xs font-medium text-nx-ink-2">{t("jobPositions.fields.description")}</Label>
              <Textarea
                dir="auto"
                value={vm.formData.description}
                onChange={(e) =>
                  vm.setFormData((prev) => ({ ...prev, description: e.target.value }))
                }
                placeholder="..."
                rows={3}
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
              />
            </div>

            <div className="flex items-center gap-2 pt-2">
              <Checkbox
                checked={vm.formData.isActive}
                onCheckedChange={(checked) =>
                  vm.setFormData((prev) => ({ ...prev, isActive: !!checked }))
                }
              />
              <span className="text-xs font-medium text-nx-ink">{t("jobPositions.activeLabel")}</span>
            </div>

            <DialogFooter className="mt-6 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => vm.setIsModalOpen(false)}
                className="border-nx-line text-nx-ink hover:border-nx-line-hi"
              >
                {t("jobPositions.cancel")}
              </Button>
              <Button
                type="submit"
                disabled={vm.isSaving}
                className="bg-primary text-nx-on-fill hover:bg-primary/90 font-medium"
              >
                {vm.isSaving
                  ? t("jobPositions.saving")
                  : vm.editingItem
                  ? t("jobPositions.updateBtn")
                  : t("jobPositions.createBtn")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* 5. Inactivation / Delete Confirmation */}
      <ConfirmationDialog
        open={!!vm.deletingId}
        onOpenChange={(open) => !open && vm.setDeletingId(null)}
        title={t("jobPositions.deleteTitle")}
        description={t("jobPositions.deleteConfirm")}
        confirmText={t("jobPositions.inactivateBtn")}
        variant="destructive"
        onConfirm={vm.handleDelete}
      />
    </div>
  );
}
