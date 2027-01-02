/**
 * Certification List View
 *
 * Pure UI component for displaying Certification list with CRUD.
 * Uses GenericCrudView for standard CRUD table UI.
 */
"use client";

import React from "react";
import { CellIdentity } from "@core/crud/cells";
import { GenericCrudView } from "@core/crud/components/generic-crud-view";
import type { CrudConfig, CrudAction } from "@core/crud/components/generic-crud-view";
import type { DataGridColumn } from "@core/crud/table";
import { Pencil, Trash2 } from "lucide-react";
import { useCertificationViewModel } from "../viewmodels/useCertificationViewModel";
import type { Certification } from "../../domain/entities/Certification";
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
export const CertificationListView = React.memo(function CertificationListView() {
  useModuleLocales(() => import("../../../locales"), "hrms-certification");
  const { vm } = useCertificationViewModel();
  const { t, language } = useI18n();
  const { staffOptions, formatStaffLabel } = useStaffDirectoryLookup();

  const columns: DataGridColumn<Certification>[] = [
    {
      key: "name",
      label: t("certification.fields.name"),
      sortable: true,
      locked: true,
      priority: "core",
      render: (value: string, row: Certification) => (
        <CellIdentity primary={value} secondary={row.issuer} />
      ),
    },
    {
      key: "issuer",
      label: t("certification.fields.issuer"),
      sortable: true,
      priority: "secondary",
    },
    {
      key: "staffMemberId",
      label: t("certification.fields.staffMemberId"),
      sortable: true,
      priority: "secondary",
      render: (value: string) => (
        <span className="font-medium text-nx-ink">{formatStaffLabel(value)}</span>
      ),
    },
    {
      key: "issuedOn",
      label: t("certification.fields.issuedOn"),
      priority: "secondary",
      render: (value: string) => (
        <span className="whitespace-nowrap text-sm tabular-nums text-nx-ink-2">
          {formatHrmsDate(value, language)}
        </span>
      ),
      sortable: true,
    },
    {
      key: "expiresOn",
      label: t("certification.fields.expiresOn"),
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

  const config: CrudConfig<Certification> = {
    titleKey: "certification.title",
    subtitleKey: "certification.description",
    resource: "certifications",
    entityTypeKey: "hrms.certification",
    tableId: "hrms.certifications",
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
        label: t("certification.fields.staffMemberId"),
        type: "server-select" as const,
        searchType: "server" as const,
        options: staffOptions,
        onServerSearch: searchStaffFieldOptions,
        debounceMs: 250,
        placeholder: t("certification.placeholders.staffMemberId"),
        required: true,
      },
      {
        name: "name",
        label: t("certification.fields.name"),
        type: "text" as const,
        placeholder: t("certification.placeholders.name"),
        required: true,
      },
      {
        name: "issuer",
        label: t("certification.fields.issuer"),
        type: "text" as const,
        placeholder: t("certification.placeholders.issuer"),
      },
      {
        name: "issuedOn",
        label: t("certification.fields.issuedOn"),
        type: "date" as const,
        placeholder: t("certification.placeholders.issuedOn"),
        required: true,
      },
      {
        name: "expiresOn",
        label: t("certification.fields.expiresOn"),
        type: "date" as const,
        placeholder: t("certification.placeholders.expiresOn"),
      },
    ],
    editFields: [
      { name: "id", type: "hidden" as const, required: true },
      {
        name: "staffMemberId",
        label: t("certification.fields.staffMemberId"),
        type: "server-select" as const,
        searchType: "server" as const,
        options: staffOptions,
        onServerSearch: searchStaffFieldOptions,
        debounceMs: 250,
        placeholder: t("certification.placeholders.staffMemberId"),
        required: true,
      },
      {
        name: "name",
        label: t("certification.fields.name"),
        type: "text" as const,
        placeholder: t("certification.placeholders.name"),
        required: true,
      },
      {
        name: "issuer",
        label: t("certification.fields.issuer"),
        type: "text" as const,
        placeholder: t("certification.placeholders.issuer"),
      },
      {
        name: "issuedOn",
        label: t("certification.fields.issuedOn"),
        type: "date" as const,
        placeholder: t("certification.placeholders.issuedOn"),
        required: true,
      },
      {
        name: "expiresOn",
        label: t("certification.fields.expiresOn"),
        type: "date" as const,
        placeholder: t("certification.placeholders.expiresOn"),
      },
    ],
    createInitialValues: {
      staffMemberId: "",
      name: "",
      issuer: "",
      issuedOn: "",
      expiresOn: "",
    },
    editInitialValues: (item: Certification) => ({
      id: item.id,
      staffMemberId: item.staffMemberId,
      name: item.name,
      issuer: item.issuer,
      issuedOn: toDateInputSlice(item.issuedOn),
      expiresOn: toDateInputSlice(item.expiresOn),
    }),
    getItemDisplayName: (item: Certification) => item.name,
    deleteService: (id: string) => vm.deleteItem(id),
    getActions: (_vmInstance, tFn, handleDeleteFn): CrudAction<Certification>[] => [
      {
        label: tFn("common.edit"),
        onClick: (item: Certification) => vm.openEditModal(item),
        variant: "ghost" as const,
        icon: <Pencil className="h-4 w-4" />,
        requiredPermission: HRMS_PERMISSIONS.CERTIFICATION_UPDATE,
      },
      {
        label: tFn("common.delete"),
        onClick: (item: Certification) => handleDeleteFn?.(item),
        variant: "ghost" as const,
        className: "text-destructive hover:text-destructive/80",
        icon: <Trash2 className="h-4 w-4" />,
        requiredPermission: HRMS_PERMISSIONS.CERTIFICATION_DELETE,
      },
    ],
    // Opts this list into real server-side sort (see EmployeeDirectoryView).
    customTableProps: {
      sortColumn: vm.sortBy,
      sortDirection: vm.sortDirection,
      onSortChange: vm.handleSortChange,
    },
  };

  return <GenericCrudView viewModel={vm} config={config} />;
});
