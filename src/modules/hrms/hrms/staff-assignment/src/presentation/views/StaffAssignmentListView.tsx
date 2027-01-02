/**
 * StaffAssignment List View
 *
 * Pure UI component for displaying StaffAssignment list with CRUD.
 * Uses GenericCrudView for standard CRUD table UI.
 */
"use client";

import React from "react";
import { CellStatusDot } from "@core/crud/cells";
import { GenericCrudView } from "@core/crud/components/generic-crud-view";
import type { CrudConfig, CrudAction } from "@core/crud/components/generic-crud-view";
import type { DataGridColumn } from "@core/crud/table";
import { Pencil, Trash2 } from "lucide-react";
import { useStaffAssignmentViewModel } from "../viewmodels/useStaffAssignmentViewModel";
import type { StaffAssignment } from "../../domain/entities/StaffAssignment";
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
export const StaffAssignmentListView = React.memo(function StaffAssignmentListView() {
  useModuleLocales(() => import("../../../locales"), "hrms-staff-assignment");
  const { vm, orgUnitOptions, searchOrgUnitOptions, formatOrgUnitLabel } =
    useStaffAssignmentViewModel();
  const { t, language } = useI18n();
  const { staffOptions, formatStaffLabel } = useStaffDirectoryLookup();

  const columns: DataGridColumn<StaffAssignment>[] = [
    {
      key: "staffMemberId",
      label: t("staffAssignment.fields.staffMemberId"),
      sortable: true,
      locked: true,
      priority: "core",
      render: (value: string) => (
        <span className="font-medium text-nx-ink">{formatStaffLabel(value)}</span>
      ),
    },
    {
      key: "organizationUnitId",
      label: t("staffAssignment.fields.organizationUnitId"),
      sortable: true,
      priority: "secondary",
      render: (value: string) => (
        <span className="font-medium text-nx-ink">{formatOrgUnitLabel(value)}</span>
      ),
    },
    {
      key: "assignmentType",
      label: t("staffAssignment.fields.assignmentType"),
      sortable: true,
      priority: "core",
      render: (value: string) => <CellStatusDot label={value} tone="info" />,
    },
    {
      key: "validFrom",
      label: t("staffAssignment.fields.validFrom"),
      priority: "core",
      render: (value: string) => (
        <span className="whitespace-nowrap text-sm tabular-nums text-nx-ink-2">
          {formatHrmsDate(value, language)}
        </span>
      ),
      sortable: true,
    },
    {
      key: "validTo",
      label: t("staffAssignment.fields.validTo"),
      priority: "secondary",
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

  const config: CrudConfig<StaffAssignment> = {
    titleKey: "staffAssignment.title",
    subtitleKey: "staffAssignment.description",
    resource: "staff-assignments",
    entityTypeKey: "hrms.staff-assignment",
    tableId: "hrms.staff-assignments",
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
        label: t("staffAssignment.fields.staffMemberId"),
        type: "server-select" as const,
        searchType: "server" as const,
        options: staffOptions,
        onServerSearch: searchStaffFieldOptions,
        debounceMs: 250,
        placeholder: t("staffAssignment.placeholders.staffMemberId"),
        required: true,
      },
      {
        name: "organizationUnitId",
        label: t("staffAssignment.fields.organizationUnitId"),
        type: "server-select" as const,
        searchType: "server" as const,
        options: orgUnitOptions,
        onServerSearch: searchOrgUnitOptions,
        debounceMs: 200,
        placeholder: t("staffAssignment.placeholders.organizationUnitId"),
        required: true,
      },
      {
        name: "assignmentType",
        label: t("staffAssignment.fields.assignmentType"),
        type: "text" as const,
        placeholder: t("staffAssignment.placeholders.assignmentType"),
        required: true,
      },
      {
        name: "validFrom",
        label: t("staffAssignment.fields.validFrom"),
        type: "date" as const,
        placeholder: t("staffAssignment.placeholders.validFrom"),
        required: true,
      },
      {
        name: "validTo",
        label: t("staffAssignment.fields.validTo"),
        type: "date" as const,
        placeholder: t("staffAssignment.placeholders.validTo"),
      },
    ],
    editFields: [
      { name: "id", type: "hidden" as const, required: true },
      {
        name: "staffMemberId",
        label: t("staffAssignment.fields.staffMemberId"),
        type: "server-select" as const,
        searchType: "server" as const,
        options: staffOptions,
        onServerSearch: searchStaffFieldOptions,
        debounceMs: 250,
        placeholder: t("staffAssignment.placeholders.staffMemberId"),
        required: true,
      },
      {
        name: "organizationUnitId",
        label: t("staffAssignment.fields.organizationUnitId"),
        type: "server-select" as const,
        searchType: "server" as const,
        options: orgUnitOptions,
        onServerSearch: searchOrgUnitOptions,
        debounceMs: 200,
        placeholder: t("staffAssignment.placeholders.organizationUnitId"),
        required: true,
      },
      {
        name: "assignmentType",
        label: t("staffAssignment.fields.assignmentType"),
        type: "text" as const,
        placeholder: t("staffAssignment.placeholders.assignmentType"),
        required: true,
      },
      {
        name: "validFrom",
        label: t("staffAssignment.fields.validFrom"),
        type: "date" as const,
        placeholder: t("staffAssignment.placeholders.validFrom"),
        required: true,
      },
      {
        name: "validTo",
        label: t("staffAssignment.fields.validTo"),
        type: "date" as const,
        placeholder: t("staffAssignment.placeholders.validTo"),
      },
    ],
    createInitialValues: {
      staffMemberId: "",
      organizationUnitId: "",
      assignmentType: "",
      validFrom: "",
      validTo: "",
    },
    editInitialValues: (item: StaffAssignment) => ({
      id: item.id,
      staffMemberId: item.staffMemberId,
      organizationUnitId: item.organizationUnitId,
      assignmentType: item.assignmentType,
      validFrom: toDateInputSlice(item.validFrom),
      validTo: toDateInputSlice(item.validTo),
    }),
    // StaffAssignment is a pure join between a staff member and an org unit —
    // it has no name-shaped field of its own, so the FK remains the most
    // identifying value available.
    getItemDisplayName: (item: StaffAssignment) =>
      `${formatStaffLabel(item.staffMemberId)} — ${formatOrgUnitLabel(item.organizationUnitId)}`,
    deleteService: (id: string) => vm.deleteItem(id),
    getActions: (_vmInstance, tFn, handleDeleteFn): CrudAction<StaffAssignment>[] => [
      {
        label: tFn("common.edit"),
        onClick: (item: StaffAssignment) => vm.openEditModal(item),
        variant: "ghost" as const,
        icon: <Pencil className="h-4 w-4" />,
        requiredPermission: HRMS_PERMISSIONS.STAFF_ASSIGNMENT_UPDATE,
      },
      {
        label: tFn("common.delete"),
        onClick: (item: StaffAssignment) => handleDeleteFn?.(item),
        variant: "ghost" as const,
        className: "text-destructive hover:text-destructive/80",
        icon: <Trash2 className="h-4 w-4" />,
        requiredPermission: HRMS_PERMISSIONS.STAFF_ASSIGNMENT_DELETE,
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
