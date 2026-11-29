"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  Plus,
  Search,
  Edit2,
  Trash2,
  AlertCircle,
  Clock,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Badge } from "@core/ui/badge";
import { Card } from "@core/ui/card";
import { Skeleton } from "@core/ui/skeleton";
import { ConfirmationDialog } from "@core/ui/confirmation-dialog";
import { useI18n } from "@core/providers/i18n-provider";
import { useWorkSchedulesViewModel } from "../viewmodels/useWorkSchedulesViewModel";
import { WorkScheduleModal } from "../components/WorkScheduleModal";
import { WeeklySchedulePreview } from "../components/WeeklySchedulePreview";

export function WorkSchedulesView() {
  const { t } = useI18n();
  const vm = useWorkSchedulesViewModel();
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const toggleExpand = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="space-y-6">
      {/* 1. Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-nx-ink sm:text-3xl">
              {t("workSchedules.title")}
            </h1>
            <Badge className="border-nx-line bg-nx-raised text-nx-ink-2 font-mono text-xs">
              {t("workSchedules.badge")}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-nx-ink-3">
            {t("workSchedules.description")}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link href="/hrms/shift-templates">
            <Button
              variant="outline"
              className="border-nx-line text-nx-ink hover:border-nx-line-hi gap-2"
            >
              <Clock className="h-4 w-4" />
              {t("workSchedules.shiftTemplatesLink")}
            </Button>
          </Link>
          <Button
            onClick={vm.openCreateModal}
            className="bg-primary text-nx-on-fill hover:bg-primary/90 font-medium gap-2"
          >
            <Plus className="h-4 w-4" />
            {t("workSchedules.addNew")}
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
              placeholder={t("workSchedules.searchPlaceholder")}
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
            <CalendarDays className="mx-auto h-10 w-10 text-nx-ink-3" />
            <h3 className="mt-3 text-base font-semibold text-nx-ink">
              {t("workSchedules.noItems")}
            </h3>
            <p className="mt-1 text-sm text-nx-ink-3">
              {vm.search
                ? t("workSchedules.emptyFiltered")
                : t("workSchedules.emptyInitial")}
            </p>
            {!vm.search && (
              <Button
                onClick={vm.openCreateModal}
                className="mt-4 bg-primary text-nx-on-fill hover:bg-primary/90 font-medium gap-2"
              >
                <Plus className="h-4 w-4" />
                {t("workSchedules.addNew")}
              </Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start text-sm">
              <thead className="border-b border-nx-line bg-nx-raised/40 text-xs font-semibold uppercase tracking-wider text-nx-ink-3">
                <tr>
                  <th className="px-5 py-3.5">{t("workSchedules.fields.code")}</th>
                  <th className="px-5 py-3.5">{t("workSchedules.fields.name")}</th>
                  <th className="px-5 py-3.5">{t("workSchedules.weeklyHours")}</th>
                  <th className="px-5 py-3.5">{t("workSchedules.workingDays")}</th>
                  <th className="px-5 py-3.5">{t("workSchedules.gracePeriods")}</th>
                  <th className="px-5 py-3.5">{t("workSchedules.status")}</th>
                  <th className="px-5 py-3.5 text-end">{t("workSchedules.actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-nx-line">
                {vm.items.map((item) => {
                  const isExpanded = expandedId === item.id;
                  return (
                    <React.Fragment key={item.id}>
                      <tr className="hover:bg-nx-raised/30 transition-colors">
                        <td className="px-5 py-4 font-mono font-medium text-primary">
                          {item.code}
                        </td>
                        <td className="px-5 py-4">
                          <div className="font-medium text-nx-ink">{item.name}</div>
                          {item.description && (
                            <div className="text-xs text-nx-ink-3 truncate max-w-xs mt-0.5">
                              {item.description}
                            </div>
                          )}
                        </td>
                        <td className="px-5 py-4 font-mono font-medium text-nx-ink">
                          {item.weeklyHours.toFixed(1)} {t("workSchedules.hrsShort")}
                        </td>
                        <td className="px-5 py-4">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => toggleExpand(item.id)}
                            className="h-7 px-2 text-xs text-nx-ink-2 hover:text-nx-ink hover:bg-nx-raised gap-1"
                          >
                            <span>{item.workingDaysCount} {t("workSchedules.daysCount")}</span>
                            {isExpanded ? (
                              <ChevronUp className="h-3.5 w-3.5" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5" />
                            )}
                          </Button>
                        </td>
                        <td className="px-5 py-4 text-xs font-mono text-nx-ink-2">
                          <div>{t("workSchedules.lateShort")}: +{item.graceLateMinutes}m</div>
                          <div>{t("workSchedules.earlyShort")}: -{item.graceEarlyDepartureMinutes}m</div>
                        </td>
                        <td className="px-5 py-4">
                          {item.isActive ? (
                            <Badge className="border-success/20 bg-success/10 text-success">
                              {t("workSchedules.activeStatus")}
                            </Badge>
                          ) : (
                            <Badge className="border-nx-line bg-nx-raised text-nx-ink-3">
                              {t("workSchedules.inactiveStatus")}
                            </Badge>
                          )}
                        </td>
                        <td className="px-5 py-4 text-end">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              aria-label="Edit schedule"
                              onClick={() => vm.openEditModal(item)}
                              className="h-8 w-8 p-0 text-nx-ink-2 hover:text-nx-ink hover:bg-nx-raised"
                            >
                              <Edit2 className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              aria-label="Delete schedule"
                              onClick={() => vm.setDeletingId(item.id)}
                              className="h-8 w-8 p-0 text-destructive/80 hover:text-destructive hover:bg-destructive/10"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>

                      {/* Expandable Weekly Preview Row */}
                      {isExpanded && (
                        <tr className="bg-nx-raised/20 border-b border-nx-line">
                          <td colSpan={7} className="px-5 py-3">
                            <div className="text-xs font-medium text-nx-ink-2 mb-1.5">
                              {t("workSchedules.weeklyPattern")}
                            </div>
                            <WeeklySchedulePreview days={item.days} />
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* 4. Create / Edit Dialog */}
      <WorkScheduleModal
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
        title={t("workSchedules.deleteTitle")}
        description={t("workSchedules.deleteConfirm")}
        confirmText={t("workSchedules.deleteScheduleBtn")}
        variant="destructive"
        onConfirm={vm.handleDelete}
      />
    </div>
  );
}
