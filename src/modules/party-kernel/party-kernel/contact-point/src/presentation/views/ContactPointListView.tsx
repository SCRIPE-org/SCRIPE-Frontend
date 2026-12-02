/**
 * ContactPoint List View
 *
 * Pure UI component for displaying ContactPoint list with CRUD.
 * Uses GenericCrudView for standard CRUD table UI.
 */
"use client";

import React from "react";
import { CellDate, CellStatusDot } from "@core/crud/cells";
import { GenericCrudView } from "@core/crud/components/generic-crud-view";
import type { CrudConfig, CrudAction } from "@core/crud/components/generic-crud-view";
import type { DataGridColumn } from "@core/crud/table";
import { Pencil, Trash2 } from "lucide-react";
import { useContactPointViewModel } from "../viewmodels/useContactPointViewModel";
import type { ContactPoint } from "../../domain/entities/ContactPoint";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { useI18n } from "@core/providers/i18n-provider";
import { resolveIntlLocale } from "@core/common/utils";

// ContactPointType (backend enum, serialized as its string name): Email, Phone, Fax, Other.
// Colour is a light categorical read, not a status signal — unrecognized values still
// render (neutral fallback) instead of disappearing.
const TYPE_STATUS_TONE: Record<string, "info" | "success" | "neutral"> = {
  Email: "info",
  Phone: "success",
  Fax: "neutral",
  Other: "neutral",
};

// Party IDs are raw GUIDs with no denormalized name on this entity (or on the backend
// DTO) to fall back to — shorten for table legibility, keep the full value in a tooltip.
function shortId(id: string | undefined): string {
  if (!id) return "-";
  return id.length > 8 ? `${id.slice(0, 8)}…` : id;
}

// P5.4: React.memo prevents unnecessary re-renders
/**
 * Documentation for module export
 */
export const ContactPointListView = React.memo(function ContactPointListView() {
  useModuleLocales(() => import("../../../locales"), "party-kernel.contactPoint");
  const { vm, lookupParties } = useContactPointViewModel();
  const { t, language } = useI18n();

  const TYPE_OPTIONS = [
    { value: "Email", label: t("contactPoint.types.Email") },
    { value: "Phone", label: t("contactPoint.types.Phone") },
    { value: "Fax", label: t("contactPoint.types.Fax") },
    { value: "Other", label: t("contactPoint.types.Other") },
  ];

  const columns: DataGridColumn<ContactPoint>[] = [
      {
        key: "partyId",
        label: t("contactPoint.columns.partyId"),
        sortable: true,
        priority: "secondary",
        render: (value: string) => (
          <span className="font-mono text-xs" title={value}>
            {shortId(value)}
          </span>
        ),
      },
      {
        key: "type",
        label: t("contactPoint.columns.type"),
        sortable: true,
        priority: "core",
        render: (value: string) => (
          <CellStatusDot
            label={t(`contactPoint.types.${value}`) || value}
            tone={TYPE_STATUS_TONE[value] ?? "neutral"}
          />
        ),
      },
      {
        key: "value",
        label: t("contactPoint.columns.value"),
        sortable: true,
        locked: true,
        priority: "core",
      },
      {
        key: "isPrimary",
        label: t("contactPoint.columns.isPrimary"),
        sortable: true,
        priority: "core",
        render: (value: boolean) => (
          <CellStatusDot
            label={value ? t("contactPoint.badges.primary") : t("contactPoint.badges.secondary")}
            tone={value ? "success" : "neutral"}
          />
        ),
      },
      {
        key: "createdAt",
        label: t("contactPoint.columns.createdAt"),
        priority: "detail",
        render: (value: string) => (
          <CellDate value={value} format="medium" locale={resolveIntlLocale(language)} muted />
        ),
      },
  ];

  const config: CrudConfig<ContactPoint> = {
    stickyActions: true,
    integratedToolbar: true,
    kpiStyle: "compact",
    enableDensityToggle: true,
    tableId: "party-kernel.contact-points",
    defaultSummaryCollapsed: true,
    titleKey: "contactPoint.title",
    subtitleKey: "contactPoint.description",
    resource: "contact-points",
    entityTypeKey: "party.contact-point",
    columns,
    createFields: [
      {
        name: "partyId",
        label: t("contactPoint.form.partyId"),
        type: "server-select" as const,
        searchType: "server" as const,
        onServerSearch: lookupParties,
        placeholder: t("contactPoint.form.partyIdPlaceholder"),
        required: true,
      },
      {
        name: "type",
        label: t("contactPoint.form.type"),
        type: "select" as const,
        options: TYPE_OPTIONS,
        placeholder: t("contactPoint.form.typePlaceholder"),
        required: true,
      },
      {
        name: "value",
        label: t("contactPoint.form.value"),
        type: "text" as const,
        placeholder: t("contactPoint.form.valuePlaceholder"),
        required: true,
      },
      {
        name: "isPrimary",
        label: t("contactPoint.form.isPrimary"),
        type: "switch" as const,
        placeholder: t("contactPoint.form.isPrimaryPlaceholder"),
      },
    ],
    editFields: [
      { name: "id", type: "hidden" as const, required: true },
      {
        name: "partyId",
        label: t("contactPoint.form.partyId"),
        type: "server-select" as const,
        searchType: "server" as const,
        onServerSearch: lookupParties,
        placeholder: t("contactPoint.form.partyIdPlaceholder"),
        required: true,
      },
      {
        name: "type",
        label: t("contactPoint.form.type"),
        type: "select" as const,
        options: TYPE_OPTIONS,
        placeholder: t("contactPoint.form.typePlaceholder"),
        required: true,
      },
      {
        name: "value",
        label: t("contactPoint.form.value"),
        type: "text" as const,
        placeholder: t("contactPoint.form.valuePlaceholder"),
        required: true,
      },
      {
        name: "isPrimary",
        label: t("contactPoint.form.isPrimary"),
        type: "switch" as const,
        placeholder: t("contactPoint.form.isPrimaryPlaceholder"),
      },
    ],
    createInitialValues: {
      partyId: "",
      type: "",
      value: "",
      isPrimary: false,
    },
    editInitialValues: (item: ContactPoint) => ({
      id: item.id,
      partyId: item.partyId,
      type: item.type,
      value: item.value,
      isPrimary: item.isPrimary,
    }),
    getItemDisplayName: (item: ContactPoint) =>
      item.type && item.value ? `${item.type}: ${item.value}` : item.value || "—",
    deleteService: (id: string) => vm.deleteItem(id),
    getActions: (_vmInstance, tFn, handleDeleteFn): CrudAction<ContactPoint>[] => [
      {
        label: tFn("common.edit"),
        onClick: (item: ContactPoint) => vm.openEditModal(item),
        variant: "ghost" as const,
        icon: <Pencil className="h-4 w-4" />,
      },
      {
        label: tFn("common.delete"),
        onClick: (item: ContactPoint) => handleDeleteFn?.(item),
        variant: "ghost" as const,
        className: "text-destructive hover:text-destructive/80",
        icon: <Trash2 className="h-4 w-4" />,
      },
    ],
  };

  return <GenericCrudView viewModel={vm} config={config} />;
});
