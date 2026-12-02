/**
 * PartyRelationship List View
 *
 * Pure UI component for displaying PartyRelationship list with CRUD.
 * Uses GenericCrudView for standard CRUD table UI.
 */
"use client";

import React from "react";
import { CellDate, CellStatusDot } from "@core/crud/cells";
import { GenericCrudView } from "@core/crud/components/generic-crud-view";
import type { CrudConfig, CrudAction } from "@core/crud/components/generic-crud-view";
import type { DataGridColumn } from "@core/crud/table";
import { Pencil, Trash2 } from "lucide-react";
import { usePartyRelationshipViewModel } from "../viewmodels/usePartyRelationshipViewModel";
import type { PartyRelationship } from "../../domain/entities/PartyRelationship";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { useI18n } from "@core/providers/i18n-provider";
import { resolveIntlLocale } from "@core/common/utils";

// PartyRelationshipType (backend enum, serialized as its string name): Guardian,
// EmergencyContact.
const TYPE_STATUS_TONE: Record<string, "info" | "warning"> = {
  Guardian: "info",
  EmergencyContact: "warning",
};

// The two linked parties are raw GUIDs — neither this entity nor the backend DTO carries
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
export const PartyRelationshipListView = React.memo(function PartyRelationshipListView() {
  useModuleLocales(() => import("../../../locales"), "party-kernel.partyRelationship");
  const { vm, lookupParties } = usePartyRelationshipViewModel();
  const { t, language } = useI18n();

  const TYPE_OPTIONS = [
    { value: "Guardian", label: t("partyRelationship.types.Guardian") },
    { value: "EmergencyContact", label: t("partyRelationship.types.EmergencyContact") },
  ];

  const columns: DataGridColumn<PartyRelationship>[] = [
      {
        key: "sourcePartyId",
        label: t("partyRelationship.columns.sourcePartyId"),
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
        key: "targetPartyId",
        label: t("partyRelationship.columns.targetPartyId"),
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
        label: t("partyRelationship.columns.relationshipType"),
        sortable: true,
        priority: "core",
        render: (value: string) => (
          <CellStatusDot
            label={t(`partyRelationship.types.${value}`) || value}
            tone={TYPE_STATUS_TONE[value] ?? "neutral"}
          />
        ),
      },
      {
        key: "createdAt",
        label: t("partyRelationship.columns.createdAt"),
        priority: "detail",
        render: (value: string) => (
          <CellDate value={value} format="medium" locale={resolveIntlLocale(language)} muted />
        ),
      },
  ];

  const config: CrudConfig<PartyRelationship> = {
    stickyActions: true,
    integratedToolbar: true,
    kpiStyle: "compact",
    enableDensityToggle: true,
    tableId: "party-kernel.party-relationships",
    defaultSummaryCollapsed: true,
    titleKey: "partyRelationship.title",
    subtitleKey: "partyRelationship.description",
    resource: "party-relationships",
    entityTypeKey: "party.relationship",
    columns,
    createFields: [
      {
        name: "sourcePartyId",
        label: t("partyRelationship.form.sourcePartyId"),
        type: "server-select" as const,
        searchType: "server" as const,
        onServerSearch: lookupParties,
        placeholder: t("partyRelationship.form.sourcePartyIdPlaceholder"),
        required: true,
      },
      {
        name: "targetPartyId",
        label: t("partyRelationship.form.targetPartyId"),
        type: "server-select" as const,
        searchType: "server" as const,
        onServerSearch: lookupParties,
        placeholder: t("partyRelationship.form.targetPartyIdPlaceholder"),
        required: true,
      },
      {
        name: "relationshipType",
        label: t("partyRelationship.form.relationshipType"),
        type: "select" as const,
        options: TYPE_OPTIONS,
        placeholder: t("partyRelationship.form.relationshipTypePlaceholder"),
        required: true,
      },
    ],
    editFields: [
      { name: "id", type: "hidden" as const, required: true },
      {
        name: "sourcePartyId",
        label: t("partyRelationship.form.sourcePartyId"),
        type: "server-select" as const,
        searchType: "server" as const,
        onServerSearch: lookupParties,
        placeholder: t("partyRelationship.form.sourcePartyIdPlaceholder"),
        required: true,
      },
      {
        name: "targetPartyId",
        label: t("partyRelationship.form.targetPartyId"),
        type: "server-select" as const,
        searchType: "server" as const,
        onServerSearch: lookupParties,
        placeholder: t("partyRelationship.form.targetPartyIdPlaceholder"),
        required: true,
      },
      {
        name: "relationshipType",
        label: t("partyRelationship.form.relationshipType"),
        type: "select" as const,
        options: TYPE_OPTIONS,
        placeholder: t("partyRelationship.form.relationshipTypePlaceholder"),
        required: true,
      },
    ],
    createInitialValues: {
      sourcePartyId: "",
      targetPartyId: "",
      relationshipType: "",
    },
    editInitialValues: (item: PartyRelationship) => ({
      id: item.id,
      sourcePartyId: item.sourcePartyId,
      targetPartyId: item.targetPartyId,
      relationshipType: item.relationshipType,
    }),
    getItemDisplayName: (item: PartyRelationship) =>
      `${t(`partyRelationship.types.${item.relationshipType}`) || item.relationshipType}: ${shortId(
        item.sourcePartyId
      )} → ${shortId(item.targetPartyId)}`,
    deleteService: (id: string) => vm.deleteItem(id),
    getActions: (_vmInstance, tFn, handleDeleteFn): CrudAction<PartyRelationship>[] => [
      {
        label: tFn("common.edit"),
        onClick: (item: PartyRelationship) => vm.openEditModal(item),
        variant: "ghost" as const,
        icon: <Pencil className="h-4 w-4" />,
      },
      {
        label: tFn("common.delete"),
        onClick: (item: PartyRelationship) => handleDeleteFn?.(item),
        variant: "ghost" as const,
        className: "text-destructive hover:text-destructive/80",
        icon: <Trash2 className="h-4 w-4" />,
      },
    ],
  };

  return <GenericCrudView viewModel={vm} config={config} />;
});
