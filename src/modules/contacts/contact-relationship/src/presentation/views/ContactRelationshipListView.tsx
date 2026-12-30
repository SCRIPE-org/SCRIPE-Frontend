/**
 * ContactRelationship List View
 *
 * Pure UI component for displaying ContactRelationship list with CRUD.
 * Uses GenericCrudView for standard CRUD table UI.
 */
"use client";

import React from "react";
import { CellDate, CellStatusDot } from "@core/crud/cells";
import { GenericCrudView } from "@core/crud/components/generic-crud-view";
import type { CrudConfig, CrudAction } from "@core/crud/components/generic-crud-view";
import type { DataGridColumn } from "@core/crud/table";
import { Pencil, Trash2 } from "lucide-react";
import { useContactRelationshipViewModel } from "../viewmodels/useContactRelationshipViewModel";
import type { ContactRelationship } from "../../domain/entities/ContactRelationship";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { useI18n } from "@core/providers/i18n-provider";
import { resolveIntlLocale } from "@core/common/utils";

// ContactRelationshipType (backend enum, serialized as its string name): Guardian,
// EmergencyContact.
const TYPE_STATUS_TONE: Record<string, "info" | "warning"> = {
  Guardian: "info",
  EmergencyContact: "warning",
};

// The two linked contacts are raw GUIDs — neither this entity nor the backend DTO carries
// a denormalized name for either side, so a shortened, tooltip-bearing id is the most
// identifying value available. Full ids are always in the title attribute.
function shortId(id: string | undefined): string {
  if (!id) return "-";
  return id.length > 8 ? `${id.slice(0, 8)}…` : id;
}

// P5.4: React.memo prevents unnecessary re-renders
/**
 * Documentation for module export
 */
export const ContactRelationshipListView = React.memo(function ContactRelationshipListView() {
  useModuleLocales(() => import("../../../locales"), "contacts.contactRelationship");
  const { vm, lookupContacts } = useContactRelationshipViewModel();
  const { t, language } = useI18n();

  const TYPE_OPTIONS = [
    { value: "Guardian", label: t("contactRelationship.types.Guardian") },
    { value: "EmergencyContact", label: t("contactRelationship.types.EmergencyContact") },
  ];

  const columns: DataGridColumn<ContactRelationship>[] = [
    {
      key: "sourceContactId",
      label: t("contactRelationship.columns.sourceContactId"),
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
      key: "targetContactId",
      label: t("contactRelationship.columns.targetContactId"),
      sortable: true,
      priority: "core",
      render: (value: string) => (
        <span className="font-mono text-xs" title={value}>
          {shortId(value)}
        </span>
      ),
    },
    {
      key: "relationshipType",
      label: t("contactRelationship.columns.relationshipType"),
      sortable: true,
      priority: "core",
      render: (value: string) => (
        <CellStatusDot
          label={t(`contactRelationship.types.${value}`) || value}
          tone={TYPE_STATUS_TONE[value] ?? "neutral"}
        />
      ),
    },
    {
      key: "createdAt",
      label: t("contactRelationship.columns.createdAt"),
      priority: "detail",
      render: (value: string) => (
        <CellDate value={value} format="medium" locale={resolveIntlLocale(language)} muted />
      ),
    },
  ];

  const config: CrudConfig<ContactRelationship> = {
    stickyActions: true,
    integratedToolbar: true,
    kpiStyle: "compact",
    enableDensityToggle: true,
    tableId: "contacts.contact-relationships",
    defaultSummaryCollapsed: true,
    titleKey: "contactRelationship.title",
    subtitleKey: "contactRelationship.description",
    resource: "contact-relationships",
    entityTypeKey: "contacts.relationship",
    columns,
    createFields: [
      {
        name: "sourceContactId",
        label: t("contactRelationship.form.sourceContactId"),
        type: "server-select" as const,
        searchType: "server" as const,
        onServerSearch: lookupContacts,
        placeholder: t("contactRelationship.form.sourceContactIdPlaceholder"),
        required: true,
      },
      {
        name: "targetContactId",
        label: t("contactRelationship.form.targetContactId"),
        type: "server-select" as const,
        searchType: "server" as const,
        onServerSearch: lookupContacts,
        placeholder: t("contactRelationship.form.targetContactIdPlaceholder"),
        required: true,
      },
      {
        name: "relationshipType",
        label: t("contactRelationship.form.relationshipType"),
        type: "select" as const,
        options: TYPE_OPTIONS,
        placeholder: t("contactRelationship.form.relationshipTypePlaceholder"),
        required: true,
      },
    ],
    editFields: [
      { name: "id", type: "hidden" as const, required: true },
      {
        name: "sourceContactId",
        label: t("contactRelationship.form.sourceContactId"),
        type: "server-select" as const,
        searchType: "server" as const,
        onServerSearch: lookupContacts,
        placeholder: t("contactRelationship.form.sourceContactIdPlaceholder"),
        required: true,
      },
      {
        name: "targetContactId",
        label: t("contactRelationship.form.targetContactId"),
        type: "server-select" as const,
        searchType: "server" as const,
        onServerSearch: lookupContacts,
        placeholder: t("contactRelationship.form.targetContactIdPlaceholder"),
        required: true,
      },
      {
        name: "relationshipType",
        label: t("contactRelationship.form.relationshipType"),
        type: "select" as const,
        options: TYPE_OPTIONS,
        placeholder: t("contactRelationship.form.relationshipTypePlaceholder"),
        required: true,
      },
    ],
    createInitialValues: {
      sourceContactId: "",
      targetContactId: "",
      relationshipType: "",
    },
    editInitialValues: (item: ContactRelationship) => ({
      id: item.id,
      sourceContactId: item.sourceContactId,
      targetContactId: item.targetContactId,
      relationshipType: item.relationshipType,
    }),
    getItemDisplayName: (item: ContactRelationship) =>
      `${t(`contactRelationship.types.${item.relationshipType}`) || item.relationshipType}: ${shortId(
        item.sourceContactId,
      )} → ${shortId(item.targetContactId)}`,
    deleteService: (id: string) => vm.deleteItem(id),
    getActions: (_vmInstance, tFn, handleDeleteFn): CrudAction<ContactRelationship>[] => [
      {
        label: tFn("common.edit"),
        onClick: (item: ContactRelationship) => vm.openEditModal(item),
        variant: "ghost" as const,
        icon: <Pencil className="h-4 w-4" />,
      },
      {
        label: tFn("common.delete"),
        onClick: (item: ContactRelationship) => handleDeleteFn?.(item),
        variant: "ghost" as const,
        className: "text-destructive hover:text-destructive/80",
        icon: <Trash2 className="h-4 w-4" />,
      },
    ],
  };

  return <GenericCrudView viewModel={vm} config={config} />;
});
