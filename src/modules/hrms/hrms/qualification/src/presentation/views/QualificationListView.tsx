/**
 * Qualification List View
 *
 * Pure UI component for displaying Qualification list with CRUD.
 * Uses GenericCrudView for standard CRUD table UI.
 */
"use client";

import React from "react";
import { CellIdentity } from "@core/crud/cells";
import { GenericCrudView } from "@core/crud/components/generic-crud-view";
import type { CrudConfig, CrudAction } from "@core/crud/components/generic-crud-view";
import type { DataGridColumn } from "@core/crud/table";
import { Pencil, Trash2 } from "lucide-react";
import { useQualificationViewModel } from "../viewmodels/useQualificationViewModel";
import type { Qualification } from "../../domain/entities/Qualification";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { useI18n } from "@core/providers/i18n-provider";
import { formatHrmsDate, toDateInputSlice } from "../../../../shared/utils/hrmsDateFormat";
import { HRMS_PERMISSIONS } from "@modules/hrms/permission-constants";
import { searchStaffFieldOptions } from "../../../../shared/components/staffLookupOptions";
import { useStaffDirectoryLookup } from "../../../../shared/components/StaffMemberSearchPicker";

// P5.4: React.memo prevents unnecessary re-renders
/**
 * Documentation for module export
 */
export const QualificationListView = React.memo(function QualificationListView() {
  useModuleLocales(() => import("../../../locales"), "hrms-qualification");
  const { vm } = useQualificationViewModel();
  const { t, language } = useI18n();
  const { staffOptions, formatStaffLabel } = useStaffDirectoryLookup();

  const columns: DataGridColumn<Qualification>[] = [
    {
      key: "title",
      label: t("qualification.fields.title"),
      sortable: true,
      locked: true,
      priority: "core",
      render: (value: string, row: Qualification) => (
        <CellIdentity primary={value} secondary={row.institution} />
      ),
    },
    {
      key: "institution",
      label: t("qualification.fields.institution"),
      sortable: true,
      priority: "secondary",
    },
    {
      key: "staffMemberId",
      label: t("qualification.fields.staffMemberId"),
      sortable: true,
      priority: "secondary",
      render: (value: string) => (
        <span className="font-medium text-nx-ink">{formatStaffLabel(value)}</span>
      ),
    },
    {
      key: "awardedOn",
      label: t("qualification.fields.awardedOn"),
      priority: "core",
      render: (value: string) => (
        <span className="whitespace-nowrap text-sm tabular-nums text-nx-ink-2">
          {formatHrmsDate(value, language)}
        </span>
      ),
      sortable: true,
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

  const config: CrudConfig<Qualification> = {
    titleKey: "qualification.title",
    subtitleKey: "qualification.description",
    resource: "qualifications",
    entityTypeKey: "hrms.qualification",
    tableId: "hrms.qualifications",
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
        label: t("qualification.fields.staffMemberId"),
        type: "server-select" as const,
        searchType: "server" as const,
        options: staffOptions,
        onServerSearch: searchStaffFieldOptions,
        debounceMs: 250,
        placeholder: t("qualification.placeholders.staffMemberId"),
        required: true,
      },
      {
        name: "title",
        label: t("qualification.fields.title"),
        type: "text" as const,
        placeholder: t("qualification.placeholders.title"),
        required: true,
      },
      {
        name: "institution",
        label: t("qualification.fields.institution"),
        type: "text" as const,
        placeholder: t("qualification.placeholders.institution"),
      },
      {
        name: "awardedOn",
        label: t("qualification.fields.awardedOn"),
        type: "date" as const,
        placeholder: t("qualification.placeholders.awardedOn"),
      },
    ],
    editFields: [
      { name: "id", type: "hidden" as const, required: true },
      {
        name: "staffMemberId",
        label: t("qualification.fields.staffMemberId"),
        type: "server-select" as const,
        searchType: "server" as const,
        options: staffOptions,
        onServerSearch: searchStaffFieldOptions,
        debounceMs: 250,
        placeholder: t("qualification.placeholders.staffMemberId"),
        required: true,
      },
      {
        name: "title",
        label: t("qualification.fields.title"),
        type: "text" as const,
        placeholder: t("qualification.placeholders.title"),
        required: true,
      },
      {
        name: "institution",
        label: t("qualification.fields.institution"),
        type: "text" as const,
        placeholder: t("qualification.placeholders.institution"),
      },
      {
        name: "awardedOn",
        label: t("qualification.fields.awardedOn"),
        type: "date" as const,
        placeholder: t("qualification.placeholders.awardedOn"),
      },
    ],
    createInitialValues: {
      staffMemberId: "",
      title: "",
      institution: "",
      awardedOn: "",
    },
    editInitialValues: (item: Qualification) => ({
      id: item.id,
      staffMemberId: item.staffMemberId,
      title: item.title,
      institution: item.institution,
      awardedOn: toDateInputSlice(item.awardedOn),
    }),
    getItemDisplayName: (item: Qualification) => item.title,
    deleteService: (id: string) => vm.deleteItem(id),
    getActions: (_vmInstance, tFn, handleDeleteFn): CrudAction<Qualification>[] => [
      {
        label: tFn("common.edit"),
        onClick: (item: Qualification) => vm.openEditModal(item),
        variant: "ghost" as const,
        icon: <Pencil className="h-4 w-4" />,
        requiredPermission: HRMS_PERMISSIONS.QUALIFICATION_UPDATE,
      },
      {
        label: tFn("common.delete"),
        onClick: (item: Qualification) => handleDeleteFn?.(item),
        variant: "ghost" as const,
        className: "text-destructive hover:text-destructive/80",
        icon: <Trash2 className="h-4 w-4" />,
        requiredPermission: HRMS_PERMISSIONS.QUALIFICATION_DELETE,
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
