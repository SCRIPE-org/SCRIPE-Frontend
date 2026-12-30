/**
 * OrganizationProfile List View
 *
 * Pure UI component for displaying OrganizationProfile list with CRUD.
 * Uses GenericCrudView for standard CRUD table UI.
 */
"use client";

import React from "react";
import { CellDate, CellIdentity } from "@core/crud/cells";
import { GenericCrudView } from "@core/crud/components/generic-crud-view";
import type { CrudConfig, CrudAction } from "@core/crud/components/generic-crud-view";
import type { DataGridColumn } from "@core/crud/table";
import { Pencil, Trash2 } from "lucide-react";
import { useOrganizationProfileViewModel } from "../viewmodels/useOrganizationProfileViewModel";
import type { OrganizationProfile } from "../../domain/entities/OrganizationProfile";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { useI18n } from "@core/providers/i18n-provider";
import { resolveIntlLocale } from "@core/common/utils";

// Contact ID is a raw GUID with no denormalized name on this entity (or on the backend
// DTO) to fall back to — shorten for table legibility, keep the full value in a tooltip.
function shortId(id: string | undefined): string {
  if (!id) return "-";
  return id.length > 8 ? `${id.slice(0, 8)}…` : id;
}

// P5.4: React.memo prevents unnecessary re-renders
/**
 * Documentation for module export
 */
export const OrganizationProfileListView = React.memo(function OrganizationProfileListView() {
  useModuleLocales(() => import("../../../locales"), "contacts.organizationProfile");
  const { vm, lookupOrganizations } = useOrganizationProfileViewModel();
  const { t, language } = useI18n();

  const columns: DataGridColumn<OrganizationProfile>[] = [
    {
      key: "contactId",
      label: t("organizationProfile.columns.contactId"),
      sortable: true,
      priority: "secondary",
      render: (value: string) => (
        <span className="font-mono text-xs" title={value}>
          {shortId(value)}
        </span>
      ),
    },
    {
      key: "legalName",
      label: t("organizationProfile.columns.legalName"),
      sortable: true,
      locked: true,
      priority: "core",
      render: (value: string) => <CellIdentity primary={value} />,
    },
    {
      key: "taxId",
      label: t("organizationProfile.columns.taxId"),
      sortable: true,
      priority: "secondary",
      render: (value: string) => value || "—",
    },
    {
      key: "createdAt",
      label: t("organizationProfile.columns.createdAt"),
      priority: "detail",
      render: (value: string) => (
        <CellDate value={value} format="medium" locale={resolveIntlLocale(language)} muted />
      ),
    },
  ];

  const config: CrudConfig<OrganizationProfile> = {
    stickyActions: true,
    integratedToolbar: true,
    kpiStyle: "compact",
    enableDensityToggle: true,
    tableId: "contacts.organization-profiles",
    defaultSummaryCollapsed: true,
    titleKey: "organizationProfile.title",
    subtitleKey: "organizationProfile.description",
    resource: "organization-profiles",
    entityTypeKey: "contacts.organization",
    dataExchange: { entityKey: "contacts.organization" },
    columns,
    createFields: [
      {
        name: "contactId",
        label: t("organizationProfile.form.contactId"),
        type: "server-select" as const,
        searchType: "server" as const,
        onServerSearch: lookupOrganizations,
        placeholder: t("organizationProfile.form.contactIdPlaceholder"),
        required: true,
      },
      {
        name: "legalName",
        label: t("organizationProfile.form.legalName"),
        type: "text" as const,
        placeholder: t("organizationProfile.form.legalNamePlaceholder"),
        required: true,
      },
      {
        name: "taxId",
        label: t("organizationProfile.form.taxId"),
        type: "text" as const,
        placeholder: t("organizationProfile.form.taxIdPlaceholder"),
      },
    ],
    editFields: [
      { name: "id", type: "hidden" as const, required: true },
      {
        name: "contactId",
        label: t("organizationProfile.form.contactId"),
        type: "server-select" as const,
        searchType: "server" as const,
        onServerSearch: lookupOrganizations,
        placeholder: t("organizationProfile.form.contactIdPlaceholder"),
        required: true,
      },
      {
        name: "legalName",
        label: t("organizationProfile.form.legalName"),
        type: "text" as const,
        placeholder: t("organizationProfile.form.legalNamePlaceholder"),
        required: true,
      },
      {
        name: "taxId",
        label: t("organizationProfile.form.taxId"),
        type: "text" as const,
        placeholder: t("organizationProfile.form.taxIdPlaceholder"),
      },
    ],
    createInitialValues: {
      contactId: "",
      legalName: "",
      taxId: "",
    },
    editInitialValues: (item: OrganizationProfile) => ({
      id: item.id,
      contactId: item.contactId,
      legalName: item.legalName,
      taxId: item.taxId,
    }),
    getItemDisplayName: (item: OrganizationProfile) => item.legalName || "—",
    deleteService: (id: string) => vm.deleteItem(id),
    getActions: (_vmInstance, tFn, handleDeleteFn): CrudAction<OrganizationProfile>[] => [
      {
        label: tFn("common.edit"),
        onClick: (item: OrganizationProfile) => vm.openEditModal(item),
        variant: "ghost" as const,
        icon: <Pencil className="h-4 w-4" />,
      },
      {
        label: tFn("common.delete"),
        onClick: (item: OrganizationProfile) => handleDeleteFn?.(item),
        variant: "ghost" as const,
        className: "text-destructive hover:text-destructive/80",
        icon: <Trash2 className="h-4 w-4" />,
      },
    ],
  };

  return <GenericCrudView viewModel={vm} config={config} />;
});
