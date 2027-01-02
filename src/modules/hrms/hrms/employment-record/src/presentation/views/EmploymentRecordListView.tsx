/**
 * EmploymentRecord List View
 *
 * Pure UI component for displaying EmploymentRecord list with CRUD.
 * Uses GenericCrudView for standard CRUD table UI.
 */
"use client";

import React from "react";
import { CellStatusDot } from "@core/crud/cells";
import { GenericCrudView } from "@core/crud/components/generic-crud-view";
import type { CrudConfig, CrudAction } from "@core/crud/components/generic-crud-view";
import type { DataGridColumn } from "@core/crud/table";
import { Pencil, Trash2 } from "lucide-react";
import { useEmploymentRecordViewModel } from "../viewmodels/useEmploymentRecordViewModel";
import type { EmploymentRecord } from "../../domain/entities/EmploymentRecord";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { useI18n } from "@core/providers/i18n-provider";
import { formatHrmsDate, toLocalDateInputValue } from "../../../../shared/utils/hrmsDateFormat";
import { HRMS_PERMISSIONS } from "@modules/hrms/permission-constants";

const EMPLOYMENT_TYPE_KEYS = [
  "FullTime",
  "PartTime",
  "Contract",
  "Temporary",
  "Internship",
  "Probationary",
] as const;

export const EmploymentRecordListView = React.memo(function EmploymentRecordListView() {
  useModuleLocales(() => import("../../../locales"), "hrms-employment-record");
  const { vm, staffOptions, activeStaffOptions } = useEmploymentRecordViewModel();
  const { t, language } = useI18n();

  const employmentTypeOptions = EMPLOYMENT_TYPE_KEYS.map((typeKey) => ({
    value: typeKey,
    label: t(`employmentRecord.types.${typeKey}`),
  }));

  const formatEmployeeDisplay = (item: EmploymentRecord): string => {
    if (item.staffMemberName) {
      return item.staffMemberCode
        ? `${item.staffMemberCode} — ${item.staffMemberName}`
        : item.staffMemberName;
    }
    const matched = staffOptions.find((opt) => opt.value === item.staffMemberId);
    return matched?.label || item.staffMemberId;
  };

  const toDateInput = (value?: Date | string | null): string => {
    if (!value) return "";
    const str = typeof value === "string" ? value : value.toISOString();
    return str.includes("T") ? str.split("T")[0] : str;
  };

  const columns: DataGridColumn<EmploymentRecord>[] = [
    {
      key: "staffMemberId",
      label: t("employmentRecord.fields.staffMemberId"),
      sortable: true,
      locked: true,
      priority: "core",
      render: (_value: string, item: EmploymentRecord) => (
        <span className="font-medium text-nx-ink">{formatEmployeeDisplay(item)}</span>
      ),
    },
    {
      key: "employmentType",
      label: t("employmentRecord.fields.employmentType"),
      sortable: true,
      priority: "core",
      render: (value: string) => (
        <CellStatusDot label={t(`employmentRecord.types.${value}`)} tone="info" />
      ),
    },
    {
      key: "startDate",
      label: t("employmentRecord.fields.startDate"),
      priority: "core",
      render: (value: string) => (
        <span className="whitespace-nowrap text-sm tabular-nums text-nx-ink-2">
          {formatHrmsDate(value, language)}
        </span>
      ),
      sortable: true,
    },
    {
      key: "endDate",
      label: t("employmentRecord.fields.endDate"),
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

  const config: CrudConfig<EmploymentRecord> = {
    titleKey: "employmentRecord.title",
    subtitleKey: "employmentRecord.description",
    resource: "employment-records",
    entityTypeKey: "hrms.employment-record",
    tableId: "hrms.employment-records",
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
        label: t("employmentRecord.fields.staffMemberId"),
        type: "searchable-select" as const,
        options: activeStaffOptions,
        placeholder: t("employmentRecord.placeholders.staffMemberId"),
        searchPlaceholder: t("employmentRecord.placeholders.staffSearch"),
        required: true,
      },
      {
        name: "employmentType",
        label: t("employmentRecord.fields.employmentType"),
        type: "select" as const,
        options: employmentTypeOptions,
        placeholder: t("employmentRecord.placeholders.employmentType"),
        required: true,
      },
      {
        name: "startDate",
        label: t("employmentRecord.fields.startDate"),
        type: "date" as const,
        placeholder: t("employmentRecord.placeholders.startDate"),
        required: true,
      },
      {
        name: "endDate",
        label: t("employmentRecord.fields.endDate"),
        type: "date" as const,
        placeholder: t("employmentRecord.placeholders.endDate"),
      },
    ],
    editFields: [
      { name: "id", type: "hidden" as const, required: true },
      {
        name: "staffMemberId",
        label: t("employmentRecord.fields.staffMemberId"),
        type: "searchable-select" as const,
        options: staffOptions,
        placeholder: t("employmentRecord.placeholders.staffMemberId"),
        searchPlaceholder: t("employmentRecord.placeholders.staffSearch"),
        required: true,
      },
      {
        name: "employmentType",
        label: t("employmentRecord.fields.employmentType"),
        type: "select" as const,
        options: employmentTypeOptions,
        placeholder: t("employmentRecord.placeholders.employmentType"),
        required: true,
      },
      {
        name: "startDate",
        label: t("employmentRecord.fields.startDate"),
        type: "date" as const,
        placeholder: t("employmentRecord.placeholders.startDate"),
        required: true,
      },
      {
        name: "endDate",
        label: t("employmentRecord.fields.endDate"),
        type: "date" as const,
        placeholder: t("employmentRecord.placeholders.endDate"),
      },
    ],
    createInitialValues: {
      staffMemberId: "",
      employmentType: "FullTime",
      startDate: toLocalDateInputValue(),
      endDate: "",
    },
    editInitialValues: (item: EmploymentRecord) => ({
      id: item.id,
      staffMemberId: item.staffMemberId,
      employmentType: item.employmentType,
      startDate: toDateInput(item.startDate),
      endDate: toDateInput(item.endDate),
    }),
    getItemDisplayName: (item: EmploymentRecord) => formatEmployeeDisplay(item),
    deleteService: (id: string) => vm.deleteItem(id),
    getActions: (_vmInstance, tFn, handleDeleteFn): CrudAction<EmploymentRecord>[] => [
      {
        label: tFn("common.edit"),
        onClick: (item: EmploymentRecord) => vm.openEditModal(item),
        variant: "ghost" as const,
        icon: <Pencil className="h-4 w-4" />,
        requiredPermission: HRMS_PERMISSIONS.EMPLOYMENT_RECORD_UPDATE,
      },
      {
        label: tFn("common.delete"),
        onClick: (item: EmploymentRecord) => handleDeleteFn?.(item),
        variant: "ghost" as const,
        className: "text-destructive hover:text-destructive/80",
        icon: <Trash2 className="h-4 w-4" />,
        requiredPermission: HRMS_PERMISSIONS.EMPLOYMENT_RECORD_DELETE,
      },
    ],
    customTableProps: {
      sortColumn: vm.sortBy,
      sortDirection: vm.sortDirection,
      onSortChange: vm.handleSortChange,
    },
  };

  return <GenericCrudView viewModel={vm} config={config} />;
});
