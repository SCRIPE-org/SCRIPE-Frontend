/**
 * PartyPerson List View
 *
 * Pure UI component for displaying PartyPerson list with CRUD.
 * Uses GenericCrudView for standard CRUD table UI.
 */
"use client";

import React from "react";
import { CellDate, CellIdentity, CellStatusDot } from "@core/crud/cells";
import { GenericCrudView } from "@core/crud/components/generic-crud-view";
import type { CrudConfig, CrudAction } from "@core/crud/components/generic-crud-view";
import type { DataGridColumn } from "@core/crud/table";
import { Pencil, Trash2 } from "lucide-react";
import { usePartyPersonViewModel } from "../viewmodels/usePartyPersonViewModel";
import type { PartyPerson } from "../../domain/entities/PartyPerson";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { useI18n } from "@core/providers/i18n-provider";
import { resolveIntlLocale } from "@core/common/utils";

// Party ID is a raw GUID with no denormalized name on this entity (or on the backend
// DTO) to fall back to — shorten for table legibility, keep the full value in a tooltip.
function shortId(id: string | undefined): string {
  if (!id) return "-";
  return id.length > 8 ? `${id.slice(0, 8)}…` : id;
}

// P5.4: React.memo prevents unnecessary re-renders
/**
 * Documentation for module export
 */
export const PartyPersonListView = React.memo(function PartyPersonListView() {
  useModuleLocales(() => import("../../../locales"), "party-kernel.partyPerson");
  const { vm, lookupParties } = usePartyPersonViewModel();
  const { t, language } = useI18n();

  const columns: DataGridColumn<PartyPerson>[] = [
      {
        key: "fullName",
        label: t("partyPerson.columns.fullName"),
        sortable: true,
        locked: true,
        priority: "core",
        render: (_value: string, item: PartyPerson) => <CellIdentity primary={item.displayName} />,
      },
      {
        key: "partyId",
        label: t("partyPerson.columns.partyId"),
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
        label: t("partyPerson.columns.firstName"),
        sortable: true,
        priority: "secondary",
      },
      {
        key: "lastName",
        label: t("partyPerson.columns.lastName"),
        sortable: true,
        priority: "secondary",
      },
      {
        key: "isMinor",
        label: t("partyPerson.columns.isMinor"),
        sortable: true,
        priority: "core",
        render: (value: boolean) => (
          <CellStatusDot
            label={value ? t("partyPerson.badges.minor") : t("partyPerson.badges.adult")}
            tone={value ? "warning" : "neutral"}
          />
        ),
      },
      {
        key: "createdAt",
        label: t("partyPerson.columns.createdAt"),
        priority: "detail",
        render: (value: string) => (
          <CellDate value={value} format="medium" locale={resolveIntlLocale(language)} muted />
        ),
      },
  ];

  const config: CrudConfig<PartyPerson> = {
    stickyActions: true,
    integratedToolbar: true,
    kpiStyle: "compact",
    enableDensityToggle: true,
    tableId: "party-kernel.party-people",
    defaultSummaryCollapsed: true,
    titleKey: "partyPerson.title",
    subtitleKey: "partyPerson.description",
    resource: "party-people",
    entityTypeKey: "party.person",
    dataExchange: { entityKey: "party.person" },
    columns,
    createFields: [
      {
        name: "partyId",
        label: t("partyPerson.form.partyId"),
        type: "server-select" as const,
        searchType: "server" as const,
        onServerSearch: lookupParties,
        placeholder: t("partyPerson.form.partyIdPlaceholder"),
        required: true,
      },
      {
        name: "firstName",
        label: t("partyPerson.form.firstName"),
        type: "text" as const,
        placeholder: t("partyPerson.form.firstNamePlaceholder"),
        required: true,
      },
      {
        name: "lastName",
        label: t("partyPerson.form.lastName"),
        type: "text" as const,
        placeholder: t("partyPerson.form.lastNamePlaceholder"),
        required: true,
      },
      {
        name: "isMinor",
        label: t("partyPerson.form.isMinor"),
        type: "switch" as const,
        placeholder: t("partyPerson.form.isMinorPlaceholder"),
      },
    ],
    editFields: [
      { name: "id", type: "hidden" as const, required: true },
      {
        name: "partyId",
        label: t("partyPerson.form.partyId"),
        type: "server-select" as const,
        searchType: "server" as const,
        onServerSearch: lookupParties,
        placeholder: t("partyPerson.form.partyIdPlaceholder"),
        required: true,
      },
      {
        name: "firstName",
        label: t("partyPerson.form.firstName"),
        type: "text" as const,
        placeholder: t("partyPerson.form.firstNamePlaceholder"),
        required: true,
      },
      {
        name: "lastName",
        label: t("partyPerson.form.lastName"),
        type: "text" as const,
        placeholder: t("partyPerson.form.lastNamePlaceholder"),
        required: true,
      },
      {
        name: "isMinor",
        label: t("partyPerson.form.isMinor"),
        type: "switch" as const,
        placeholder: t("partyPerson.form.isMinorPlaceholder"),
      },
    ],
    createInitialValues: {
      partyId: "",
      firstName: "",
      lastName: "",
      isMinor: false,
    },
    editInitialValues: (item: PartyPerson) => ({
      id: item.id,
      partyId: item.partyId,
      firstName: item.firstName,
      lastName: item.lastName,
      isMinor: item.isMinor,
    }),
    getItemDisplayName: (item: PartyPerson) => item.displayName || "—",
    deleteService: (id: string) => vm.deleteItem(id),
    getActions: (_vmInstance, tFn, handleDeleteFn): CrudAction<PartyPerson>[] => [
      {
        label: tFn("common.edit"),
        onClick: (item: PartyPerson) => vm.openEditModal(item),
        variant: "ghost" as const,
        icon: <Pencil className="h-4 w-4" />,
      },
      {
        label: tFn("common.delete"),
        onClick: (item: PartyPerson) => handleDeleteFn?.(item),
        variant: "ghost" as const,
        className: "text-destructive hover:text-destructive/80",
        icon: <Trash2 className="h-4 w-4" />,
      },
    ],
  };

  return <GenericCrudView viewModel={vm} config={config} />;
});
