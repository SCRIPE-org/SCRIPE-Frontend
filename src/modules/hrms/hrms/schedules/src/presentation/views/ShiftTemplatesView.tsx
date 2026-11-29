"use client";

import React from "react";
import Link from "next/link";
import {
  Clock,
  Plus,
  Search,
  Edit2,
  Trash2,
  AlertCircle,
  CalendarDays,
  Moon,
} from "lucide-react";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Badge } from "@core/ui/badge";
import { Card } from "@core/ui/card";
import { Skeleton } from "@core/ui/skeleton";
import { ConfirmationDialog } from "@core/ui/confirmation-dialog";
import { useI18n } from "@core/providers/i18n-provider";
import { useShiftTemplatesViewModel } from "../viewmodels/useShiftTemplatesViewModel";
import { ShiftTemplateModal } from "../components/ShiftTemplateModal";

export function ShiftTemplatesView() {
  const { t } = useI18n();
  const vm = useShiftTemplatesViewModel();

  return (
    <div className="space-y-6">
      {/* 1. Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-nx-ink sm:text-3xl">
              {t("shiftTemplates.title")}
            </h1>
            <Badge className="border-nx-line bg-nx-raised text-nx-ink-2 font-mono text-xs">
              {t("shiftTemplates.badge")}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-nx-ink-3">
            {t("shiftTemplates.description")}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link href="/hrms/work-schedules">
            <Button
              variant="outline"
              className="border-nx-line text-nx-ink hover:border-nx-line-hi gap-2"
            >
              <CalendarDays className="h-4 w-4" />
              {t("shiftTemplates.workSchedulesLink")}
            </Button>
          </Link>
          <Button
            onClick={vm.openCreateModal}
            className="bg-primary text-nx-on-fill hover:bg-primary/90 font-medium gap-2"
          >
            <Plus className="h-4 w-4" />
            {t("shiftTemplates.addNew")}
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
              placeholder={t("shiftTemplates.searchPlaceholder")}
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
            <Clock className="mx-auto h-10 w-10 text-nx-ink-3" />
            <h3 className="mt-3 text-base font-semibold text-nx-ink">
              {t("shiftTemplates.noItems")}
            </h3>
            <p className="mt-1 text-sm text-nx-ink-3">
              {vm.search
                ? t("shiftTemplates.emptyFiltered")
                : t("shiftTemplates.emptyInitial")}
            </p>
            {!vm.search && (
              <Button
                onClick={vm.openCreateModal}
                className="mt-4 bg-primary text-nx-on-fill hover:bg-primary/90 font-medium gap-2"
              >
                <Plus className="h-4 w-4" />
                {t("shiftTemplates.addNew")}
              </Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start text-sm">
              <thead className="border-b border-nx-line bg-nx-raised/40 text-xs font-semibold uppercase tracking-wider text-nx-ink-3">
                <tr>
                  <th className="px-5 py-3.5">{t("shiftTemplates.fields.code")}</th>
                  <th className="px-5 py-3.5">{t("shiftTemplates.fields.name")}</th>
                  <th className="px-5 py-3.5">{t("shiftTemplates.workingWindow")}</th>
                  <th className="px-5 py-3.5">{t("shiftTemplates.duration")}</th>
                  <th className="px-5 py-3.5">{t("shiftTemplates.breakLabel")}</th>
                  <th className="px-5 py-3.5">{t("shiftTemplates.graceRules")}</th>
                  <th className="px-5 py-3.5">{t("shiftTemplates.status")}</th>
                  <th className="px-5 py-3.5 text-end">{t("shiftTemplates.actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-nx-line">
                {vm.items.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-nx-raised/30 transition-colors"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        {item.colorHex && (
                          <span
                            className="h-2.5 w-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: item.colorHex }}
                          />
                        )}
                        <span className="font-mono font-medium text-primary">
                          {item.code}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-4 font-medium text-nx-ink">
                      {item.name}
                    </td>
                    <td className="px-5 py-4 font-mono text-nx-ink">
                      <div className="flex items-center gap-1.5">
                        <span>{item.formattedTimeSpan}</span>
                        {item.isOvernight && (
                          <Badge className="border-warning/20 bg-warning/10 text-warning text-[10px] px-1 py-0 gap-0.5">
                            <Moon className="h-2.5 w-2.5" />
                            {t("shiftTemplates.overnightShort")}
                          </Badge>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-4 font-mono font-medium text-nx-ink">
                      {item.durationHours.toFixed(1)} {t("workSchedules.hrsShort")}
                    </td>
                    <td className="px-5 py-4 font-mono text-xs text-nx-ink-2">
                      {item.breakMinutes} {t("shiftTemplates.minsShort")}
                    </td>
                    <td className="px-5 py-4 text-xs font-mono text-nx-ink-2">
                      <div>+{item.graceLateMinutes}m / -{item.graceEarlyDepartureMinutes}m</div>
                    </td>
                    <td className="px-5 py-4">
                      {item.isActive ? (
                        <Badge className="border-success/20 bg-success/10 text-success">
                          {t("shiftTemplates.activeStatus")}
                        </Badge>
                      ) : (
                        <Badge className="border-nx-line bg-nx-raised text-nx-ink-3">
                          {t("shiftTemplates.inactiveStatus")}
                        </Badge>
                      )}
                    </td>
                    <td className="px-5 py-4 text-end">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label="Edit shift template"
                          onClick={() => vm.openEditModal(item)}
                          className="h-8 w-8 p-0 text-nx-ink-2 hover:text-nx-ink hover:bg-nx-raised"
                        >
                          <Edit2 className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label="Delete shift template"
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
      <ShiftTemplateModal
        open={vm.isModalOpen}
        onOpenChange={vm.setIsModalOpen}
        editingItem={vm.editingItem}
        onSave={vm.handleSave}
        isSaving={vm.isSaving}
        error={vm.saveError}
      />

      {/* 5. Inactivation / Delete Confirmation */}
      <ConfirmationDialog
        open={!!vm.deletingId}
        onOpenChange={(open) => !open && vm.setDeletingId(null)}
        title={t("shiftTemplates.deleteTitle")}
        description={t("shiftTemplates.deleteConfirm")}
        confirmText={t("shiftTemplates.deleteShiftBtn")}
        variant="destructive"
        onConfirm={vm.handleDelete}
      />
    </div>
  );
}
