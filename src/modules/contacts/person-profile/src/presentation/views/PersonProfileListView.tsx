/**
 * PersonProfile List View
 *
 * Pure UI component for displaying PersonProfile list with CRUD.
 * Uses GenericCrudView for standard CRUD table UI.
 */
"use client";

import React from "react";
import { CellDate, CellIdentity, CellStatusDot } from "@core/crud/cells";
import { GenericCrudView } from "@core/crud/components/generic-crud-view";
import type { CrudConfig, CrudAction } from "@core/crud/components/generic-crud-view";
import type { DataGridColumn } from "@core/crud/table";
import { Pencil, Trash2 } from "lucide-react";
import { usePersonProfileViewModel } from "../viewmodels/usePersonProfileViewModel";
import type { PersonProfile } from "../../domain/entities/PersonProfile";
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
export const PersonProfileListView = React.memo(function PersonProfileListView() {
  useModuleLocales(() => import("../../../locales"), "contacts.personProfile");
  const { vm, lookupContacts } = usePersonProfileViewModel();
  const { t, language } = useI18n();

  const columns: DataGridColumn<PersonProfile>[] = [
    {
      key: "fullName",
      label: t("personProfile.columns.fullName"),
      sortable: true,
      locked: true,
      priority: "core",
      render: (_value: string, item: PersonProfile) => <CellIdentity primary={item.displayName} />,
    },
    {
      key: "contactId",
      label: t("personProfile.columns.contactId"),
      sortable: true,
      priority: "detail",
      render: (value: string) => (
        <span className="font-mono text-xs" title={value}>
          {shortId(value)}
        </span>
      ),
    },
    {
      key: "firstName",
      label: t("personProfile.columns.firstName"),
      sortable: true,
      priority: "secondary",
    },
    {
      key: "lastName",
      label: t("personProfile.columns.lastName"),
      sortable: true,
      priority: "secondary",
    },
    {
      key: "isMinor",
      label: t("personProfile.columns.isMinor"),
      sortable: true,
      priority: "core",
      render: (value: boolean) => (
        <CellStatusDot
          label={value ? t("personProfile.badges.minor") : t("personProfile.badges.adult")}
          tone={value ? "warning" : "neutral"}
        />
      ),
    },
    {
      key: "createdAt",
      label: t("personProfile.columns.createdAt"),
      priority: "detail",
      render: (value: string) => (
        <CellDate value={value} format="medium" locale={resolveIntlLocale(language)} muted />
      ),
    },
  ];

  const config: CrudConfig<PersonProfile> = {
    stickyActions: true,
    integratedToolbar: true,
    kpiStyle: "compact",
    enableDensityToggle: true,
    tableId: "contacts.person-profiles",
    defaultSummaryCollapsed: true,
    titleKey: "personProfile.title",
    subtitleKey: "personProfile.description",
    resource: "person-profiles",
    entityTypeKey: "contacts.person",
    dataExchange: { entityKey: "contacts.person" },
    columns,
    createFields: [
      {
        name: "contactId",
        label: t("personProfile.form.contactId"),
        type: "server-select" as const,
        searchType: "server" as const,
        onServerSearch: lookupContacts,
        placeholder: t("personProfile.form.contactIdPlaceholder"),
        required: true,
      },
      {
        name: "firstName",
        label: t("personProfile.form.firstName"),
        type: "text" as const,
        placeholder: t("personProfile.form.firstNamePlaceholder"),
        required: true,
      },
      {
        name: "lastName",
        label: t("personProfile.form.lastName"),
        type: "text" as const,
        placeholder: t("personProfile.form.lastNamePlaceholder"),
        required: true,
      },
      {
        name: "isMinor",
        label: t("personProfile.form.isMinor"),
        type: "switch" as const,
        placeholder: t("personProfile.form.isMinorPlaceholder"),
      },
    ],
    editFields: [
      { name: "id", type: "hidden" as const, required: true },
      {
        name: "contactId",
        label: t("personProfile.form.contactId"),
        type: "server-select" as const,
        searchType: "server" as const,
        onServerSearch: lookupContacts,
        placeholder: t("personProfile.form.contactIdPlaceholder"),
        required: true,
      },
      {
        name: "firstName",
        label: t("personProfile.form.firstName"),
        type: "text" as const,
        placeholder: t("personProfile.form.firstNamePlaceholder"),
        required: true,
      },
      {
        name: "lastName",
        label: t("personProfile.form.lastName"),
        type: "text" as const,
        placeholder: t("personProfile.form.lastNamePlaceholder"),
        required: true,
      },
      {
        name: "isMinor",
        label: t("personProfile.form.isMinor"),
        type: "switch" as const,
        placeholder: t("personProfile.form.isMinorPlaceholder"),
      },
    ],
    createInitialValues: {
      contactId: "",
      firstName: "",
      lastName: "",
      isMinor: false,
    },
    editInitialValues: (item: PersonProfile) => ({
      id: item.id,
      contactId: item.contactId,
      firstName: item.firstName,
      lastName: item.lastName,
      isMinor: item.isMinor,
    }),
    getItemDisplayName: (item: PersonProfile) => item.displayName || "—",
    deleteService: (id: string) => vm.deleteItem(id),
    getActions: (_vmInstance, tFn, handleDeleteFn): CrudAction<PersonProfile>[] => [
      {
        label: tFn("common.edit"),
        onClick: (item: PersonProfile) => vm.openEditModal(item),
        variant: "ghost" as const,
        icon: <Pencil className="h-4 w-4" />,
      },
      {
        label: tFn("common.delete"),
        onClick: (item: PersonProfile) => handleDeleteFn?.(item),
        variant: "ghost" as const,
        className: "text-destructive hover:text-destructive/80",
        icon: <Trash2 className="h-4 w-4" />,
      },
    ],
  };

  return <GenericCrudView viewModel={vm} config={config} />;
});
