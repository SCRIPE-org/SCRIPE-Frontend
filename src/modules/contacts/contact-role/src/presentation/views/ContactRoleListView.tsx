/**
 * ContactRole List View
 *
 * Pure UI component for displaying ContactRole list with CRUD.
 * Uses GenericCrudView for standard CRUD table UI.
 */
"use client";

import React from "react";
import { CellDate, CellStatusDot } from "@core/crud/cells";
import { GenericCrudView } from "@core/crud/components/generic-crud-view";
import type { CrudConfig, CrudAction } from "@core/crud/components/generic-crud-view";
import type { DataGridColumn } from "@core/crud/table";
import { Pencil, Trash2 } from "lucide-react";
import { useContactRoleViewModel } from "../viewmodels/useContactRoleViewModel";
import type { ContactRole } from "../../domain/entities/ContactRole";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { useI18n } from "@core/providers/i18n-provider";
import { resolveIntlLocale } from "@core/common/utils";

// ContactRoleType (backend enum, serialized as its string name): Customer, Booker, Payer,
// Partner, Vendor, AcademyOrganization.
const TYPE_STATUS_TONE: Record<string, "neutral" | "info" | "success"> = {
  Customer: "neutral",
  Booker: "info",
  Payer: "success",
  Partner: "neutral",
  Vendor: "neutral",
  AcademyOrganization: "info",
};

// The contact this role belongs to is a raw GUID — neither this entity nor the backend
// DTO carries a denormalized contact name, so a shortened, tooltip-bearing id is the most
// identifying value available. Full id is always in the title attribute.
function shortId(id: string | undefined): string {
  if (!id) return "-";
  return id.length > 8 ? `${id.slice(0, 8)}…` : id;
}

// P5.4: React.memo prevents unnecessary re-renders
/**
 * Documentation for module export
 */
export const ContactRoleListView = React.memo(function ContactRoleListView() {
  useModuleLocales(() => import("../../../locales"), "contacts.contactRole");
  const { vm, lookupContacts } = useContactRoleViewModel();
  const { t, language } = useI18n();

  const TYPE_OPTIONS = [
    { value: "Customer", label: t("contactRole.types.Customer") },
    { value: "Booker", label: t("contactRole.types.Booker") },
    { value: "Payer", label: t("contactRole.types.Payer") },
    { value: "Partner", label: t("contactRole.types.Partner") },
    { value: "Vendor", label: t("contactRole.types.Vendor") },
    { value: "AcademyOrganization", label: t("contactRole.types.AcademyOrganization") },
  ];

  const columns: DataGridColumn<ContactRole>[] = [
    {
      key: "contactId",
      label: t("contactRole.columns.contactId"),
      sortable: true,
      locked: true,
      priority: "core",
      render: (value: string) => (
        <span className="font-mono text-xs" title={value}>
          {shortId(value)}
        </span>
      ),
    },
    {
      key: "roleType",
      label: t("contactRole.columns.roleType"),
      sortable: true,
      priority: "core",
      render: (value: string) => (
        <CellStatusDot
          label={t(`contactRole.types.${value}`) || value}
          tone={TYPE_STATUS_TONE[value] ?? "neutral"}
        />
      ),
    },
    {
      key: "createdAt",
      label: t("contactRole.columns.createdAt"),
      priority: "detail",
      render: (value: string) => (
        <CellDate value={value} format="medium" locale={resolveIntlLocale(language)} muted />
      ),
    },
  ];

  const config: CrudConfig<ContactRole> = {
    stickyActions: true,
    integratedToolbar: true,
    kpiStyle: "compact",
    enableDensityToggle: true,
    tableId: "contacts.contact-roles",
    defaultSummaryCollapsed: true,
    titleKey: "contactRole.title",
    subtitleKey: "contactRole.description",
    resource: "contact-roles",
    entityTypeKey: "contacts.role",
    columns,
    createFields: [
      {
        name: "contactId",
        label: t("contactRole.form.contactId"),
        type: "server-select" as const,
        searchType: "server" as const,
        onServerSearch: lookupContacts,
        placeholder: t("contactRole.form.contactIdPlaceholder"),
        required: true,
      },
      {
        name: "roleType",
        label: t("contactRole.form.roleType"),
        type: "select" as const,
        options: TYPE_OPTIONS,
        placeholder: t("contactRole.form.roleTypePlaceholder"),
        required: true,
      },
    ],
    editFields: [
      { name: "id", type: "hidden" as const, required: true },
      {
        name: "contactId",
        label: t("contactRole.form.contactId"),
        type: "server-select" as const,
        searchType: "server" as const,
        onServerSearch: lookupContacts,
        placeholder: t("contactRole.form.contactIdPlaceholder"),
        required: true,
      },
      {
        name: "roleType",
        label: t("contactRole.form.roleType"),
        type: "select" as const,
        options: TYPE_OPTIONS,
        placeholder: t("contactRole.form.roleTypePlaceholder"),
        required: true,
      },
    ],
    createInitialValues: {
      contactId: "",
      roleType: "",
    },
    editInitialValues: (item: ContactRole) => ({
      id: item.id,
      contactId: item.contactId,
      roleType: item.roleType,
    }),
    getItemDisplayName: (item: ContactRole) =>
      `${t(`contactRole.types.${item.roleType}`) || item.roleType} — ${shortId(item.contactId)}`,
    deleteService: (id: string) => vm.deleteItem(id),
    getActions: (_vmInstance, tFn, handleDeleteFn): CrudAction<ContactRole>[] => [
      {
        label: tFn("common.edit"),
        onClick: (item: ContactRole) => vm.openEditModal(item),
        variant: "ghost" as const,
        icon: <Pencil className="h-4 w-4" />,
      },
      {
        label: tFn("common.delete"),
        onClick: (item: ContactRole) => handleDeleteFn?.(item),
        variant: "ghost" as const,
        className: "text-destructive hover:text-destructive/80",
        icon: <Trash2 className="h-4 w-4" />,
      },
    ],
  };

  return <GenericCrudView viewModel={vm} config={config} />;
});
