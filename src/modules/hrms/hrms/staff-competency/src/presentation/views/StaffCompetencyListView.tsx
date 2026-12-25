/**
 * StaffCompetency List View
 *
 * Pure UI component for displaying StaffCompetency list with CRUD.
 * Uses GenericCrudView for standard CRUD table UI.
 */
"use client";

import React from "react";
import { CellStatusDot } from "@core/crud/cells";
import { GenericCrudView } from "@core/crud/components/generic-crud-view";
import type { CrudConfig, CrudAction } from "@core/crud/components/generic-crud-view";
import type { DataGridColumn } from "@core/crud/table";
import { Pencil, Trash2 } from "lucide-react";
import { useStaffCompetencyViewModel } from "../viewmodels/useStaffCompetencyViewModel";
import type { StaffCompetency } from "../../domain/entities/StaffCompetency";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { useI18n } from "@core/providers/i18n-provider";
import { formatHrmsDate } from "../../../../shared/utils/hrmsDateFormat";
import { HRMS_PERMISSIONS } from "@modules/hrms/permission-constants";
import { searchStaffFieldOptions } from "../../../../shared/components/staffLookupOptions";
import { useStaffDirectoryLookup } from "../../../../shared/components/StaffMemberSearchPicker";

// P5.4: React.memo prevents unnecessary re-renders
/**
 * Documentation for module export
 */
export const StaffCompetencyListView = React.memo(function StaffCompetencyListView() {
  useModuleLocales(() => import("../../../locales"), "hrms-staff-competency");
  const { vm } = useStaffCompetencyViewModel();
  const { t, language } = useI18n();
  const { staffOptions, formatStaffLabel } = useStaffDirectoryLookup();

  const columns: DataGridColumn<StaffCompetency>[] = [
    {
      key: "competencyName",
      label: t("staffCompetency.fields.competencyName"),
      sortable: true,
      locked: true,
      priority: "core",
    },
    {
      key: "level",
      label: t("staffCompetency.fields.level"),
      sortable: true,
      priority: "core",
      render: (value: string) => <CellStatusDot label={value} tone="accent" />,
    },
    {
      key: "staffMemberId",
      label: t("staffCompetency.fields.staffMemberId"),
      sortable: true,
      priority: "secondary",
      render: (value: string) => (
        <span className="font-medium text-nx-ink">{formatStaffLabel(value)}</span>
      ),
    },
    {
      key: "createdAt",
      label: t("common.createdAt"),
      priority: "detail",
      render: (value: string) => (
        <span className="whitespace-nowrap text-sm tabular-nums text-nx-ink-3">
          {formatHrmsDate(value, language)}
        </span>
      ),
    },
  ];

  const config: CrudConfig<StaffCompetency> = {
    titleKey: "staffCompetency.title",
    subtitleKey: "staffCompetency.description",
    resource: "staff-competencies",
    entityTypeKey: "hrms.staff-competency",
    tableId: "hrms.staff-competencies",
    layoutPreset: "operational-split",
    defaultSummaryCollapsed: true,
    integratedToolbar: true,
    kpiStyle: "compact",
    kpiCollapsible: true,
    statusTabsVariant: "underline",
    enableDensityToggle: true,
    columns,
    createFields: [
      {
        name: "staffMemberId",
        label: t("staffCompetency.fields.staffMemberId"),
        type: "server-select" as const,
        searchType: "server" as const,
        options: staffOptions,
        onServerSearch: searchStaffFieldOptions,
        debounceMs: 250,
        placeholder: t("staffCompetency.placeholders.staffMemberId"),
        required: true,
      },
      {
        name: "competencyName",
        label: t("staffCompetency.fields.competencyName"),
        type: "text" as const,
        placeholder: t("staffCompetency.placeholders.competencyName"),
        required: true,
      },
      {
        name: "level",
        label: t("staffCompetency.fields.level"),
        type: "text" as const,
        placeholder: t("staffCompetency.placeholders.level"),
        required: true,
      },
    ],
    editFields: [
      { name: "id", type: "hidden" as const, required: true },
      {
        name: "staffMemberId",
        label: t("staffCompetency.fields.staffMemberId"),
        type: "server-select" as const,
        searchType: "server" as const,
        options: staffOptions,
        onServerSearch: searchStaffFieldOptions,
        debounceMs: 250,
        placeholder: t("staffCompetency.placeholders.staffMemberId"),
        required: true,
      },
      {
        name: "competencyName",
        label: t("staffCompetency.fields.competencyName"),
        type: "text" as const,
        placeholder: t("staffCompetency.placeholders.competencyName"),
        required: true,
      },
      {
        name: "level",
        label: t("staffCompetency.fields.level"),
        type: "text" as const,
        placeholder: t("staffCompetency.placeholders.level"),
        required: true,
      },
    ],
    createInitialValues: {
      staffMemberId: "",
      competencyName: "",
      level: "",
    },
    editInitialValues: (item: StaffCompetency) => ({
      id: item.id,
      staffMemberId: item.staffMemberId,
      competencyName: item.competencyName,
      level: item.level,
    }),
    getItemDisplayName: (item: StaffCompetency) => item.competencyName,
    deleteService: (id: string) => vm.deleteItem(id),
    getActions: (_vmInstance, tFn, handleDeleteFn): CrudAction<StaffCompetency>[] => [
      {
        label: tFn("common.edit"),
        onClick: (item: StaffCompetency) => vm.openEditModal(item),
        variant: "ghost" as const,
        icon: <Pencil className="h-4 w-4" />,
        requiredPermission: HRMS_PERMISSIONS.STAFF_COMPETENCY_UPDATE,
      },
      {
        label: tFn("common.delete"),
        onClick: (item: StaffCompetency) => handleDeleteFn?.(item),
        variant: "ghost" as const,
        className: "text-destructive hover:text-destructive/80",
        icon: <Trash2 className="h-4 w-4" />,
        requiredPermission: HRMS_PERMISSIONS.STAFF_COMPETENCY_DELETE,
      },
    ],
    // Opts this list into real server-side sort (see EmployeeDirectoryView
    // for the full rationale). Unset, a column click stays client-side-only.
    customTableProps: {
      sortColumn: vm.sortBy,
      sortDirection: vm.sortDirection,
      onSortChange: vm.handleSortChange,
    },
  };

  return <GenericCrudView viewModel={vm} config={config} />;
});
