/**
 * MergeCandidate List View
 *
 * Pure UI component for displaying MergeCandidate list with CRUD.
 * Uses GenericCrudView for standard CRUD table UI.
 */
"use client";

import React from "react";
import { CellDate, CellNumeric, CellStatusDot } from "@core/crud/cells";
import { GenericCrudView } from "@core/crud/components/generic-crud-view";
import type { CrudConfig, CrudAction } from "@core/crud/components/generic-crud-view";
import type { DataGridColumn } from "@core/crud/table";
import { Pencil, Trash2 } from "lucide-react";
import { useMergeCandidateViewModel } from "../viewmodels/useMergeCandidateViewModel";
import type { MergeCandidate } from "../../domain/entities/MergeCandidate";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { useI18n } from "@core/providers/i18n-provider";
import { resolveIntlLocale } from "@core/common/utils";

// MergeCandidateStatus (backend enum, serialized as its string name): Pending, Confirmed,
// Rejected, Merged — this is a genuine workflow state, so it gets the semantic status ramp.
const STATUS_TONE: Record<string, "warning" | "success" | "danger" | "info" | "neutral"> = {
  Pending: "warning",
  Confirmed: "success",
  Rejected: "danger",
  Merged: "info",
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
export const MergeCandidateListView = React.memo(function MergeCandidateListView() {
  useModuleLocales(() => import("../../../locales"), "party-kernel.mergeCandidate");
  const { vm, lookupParties } = useMergeCandidateViewModel();
  const { t, language } = useI18n();

  const STATUS_OPTIONS = [
    { value: "Pending", label: t("mergeCandidate.statuses.Pending") },
    { value: "Confirmed", label: t("mergeCandidate.statuses.Confirmed") },
    { value: "Rejected", label: t("mergeCandidate.statuses.Rejected") },
    { value: "Merged", label: t("mergeCandidate.statuses.Merged") },
  ];

  const columns: DataGridColumn<MergeCandidate>[] = [
      {
        key: "primaryPartyId",
        label: t("mergeCandidate.columns.primaryPartyId"),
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
        key: "duplicatePartyId",
        label: t("mergeCandidate.columns.duplicatePartyId"),
        sortable: true,
        priority: "core",
        render: (value: string) => (
          <span className="font-mono text-xs" title={value}>
            {shortId(value)}
          </span>
        ),
      },
      {
        key: "matchScore",
        label: t("mergeCandidate.columns.matchScore"),
        sortable: true,
        priority: "core",
        numeric: true,
        align: "end",
        render: (value: number | undefined) =>
          value === undefined ? (
            "—"
          ) : (
            <CellNumeric
              value={Math.round(value * 100)}
              format="percent"
              maximumFractionDigits={0}
              tone={value >= 0.9 ? "positive" : "default"}
              emphasize={value >= 0.9}
              locale={resolveIntlLocale(language)}
            />
          ),
      },
      {
        key: "status",
        label: t("mergeCandidate.columns.status"),
        sortable: true,
        priority: "core",
        render: (value: string) => (
          <CellStatusDot
            label={t(`mergeCandidate.statuses.${value}`) || value}
            tone={STATUS_TONE[value] ?? "neutral"}
          />
        ),
      },
      {
        key: "reason",
        label: t("mergeCandidate.columns.reason"),
        sortable: true,
        priority: "secondary",
        render: (value: string) => value || "—",
      },
      {
        key: "createdAt",
        label: t("mergeCandidate.columns.createdAt"),
        priority: "detail",
        render: (value: string) => (
          <CellDate value={value} format="medium" locale={resolveIntlLocale(language)} muted />
        ),
      },
  ];

  const config: CrudConfig<MergeCandidate> = {
    stickyActions: true,
    integratedToolbar: true,
    kpiStyle: "compact",
    enableDensityToggle: true,
    tableId: "party-kernel.merge-candidates",
    defaultSummaryCollapsed: true,
    titleKey: "mergeCandidate.title",
    subtitleKey: "mergeCandidate.description",
    resource: "merge-candidates",
    entityTypeKey: "party.merge-candidate",
    columns,
    createFields: [
      {
        name: "primaryPartyId",
        label: t("mergeCandidate.form.primaryPartyId"),
        type: "server-select" as const,
        searchType: "server" as const,
        onServerSearch: lookupParties,
        placeholder: t("mergeCandidate.form.primaryPartyIdPlaceholder"),
        required: true,
      },
      {
        name: "duplicatePartyId",
        label: t("mergeCandidate.form.duplicatePartyId"),
        type: "server-select" as const,
        searchType: "server" as const,
        onServerSearch: lookupParties,
        placeholder: t("mergeCandidate.form.duplicatePartyIdPlaceholder"),
        required: true,
      },
      {
        name: "status",
        label: t("mergeCandidate.form.status"),
        type: "select" as const,
        options: STATUS_OPTIONS,
        placeholder: t("mergeCandidate.form.statusPlaceholder"),
        required: true,
      },
      {
        name: "reason",
        label: t("mergeCandidate.form.reason"),
        type: "text" as const,
        placeholder: t("mergeCandidate.form.reasonPlaceholder"),
      },
    ],
    editFields: [
      { name: "id", type: "hidden" as const, required: true },
      {
        name: "primaryPartyId",
        label: t("mergeCandidate.form.primaryPartyId"),
        type: "server-select" as const,
        searchType: "server" as const,
        onServerSearch: lookupParties,
        placeholder: t("mergeCandidate.form.primaryPartyIdPlaceholder"),
        required: true,
      },
      {
        name: "duplicatePartyId",
        label: t("mergeCandidate.form.duplicatePartyId"),
        type: "server-select" as const,
        searchType: "server" as const,
        onServerSearch: lookupParties,
        placeholder: t("mergeCandidate.form.duplicatePartyIdPlaceholder"),
        required: true,
      },
      {
        name: "status",
        label: t("mergeCandidate.form.status"),
        type: "select" as const,
        options: STATUS_OPTIONS,
        placeholder: t("mergeCandidate.form.statusPlaceholder"),
        required: true,
      },
      {
        name: "reason",
        label: t("mergeCandidate.form.reason"),
        type: "text" as const,
        placeholder: t("mergeCandidate.form.reasonPlaceholder"),
      },
    ],
    createInitialValues: {
      primaryPartyId: "",
      duplicatePartyId: "",
      status: "",
      reason: "",
    },
    editInitialValues: (item: MergeCandidate) => ({
      id: item.id,
      primaryPartyId: item.primaryPartyId,
      duplicatePartyId: item.duplicatePartyId,
      status: item.status,
      reason: item.reason,
    }),
    // MergeCandidate is a dedup-workflow join entity — no name field exists on either the
    // frontend entity or the backend DTO. `reason` (e.g. "Same email address") is the most
    // human-identifying text available; falls back to the primary party's id if empty.
    getItemDisplayName: (item: MergeCandidate) => item.reason || "—",
    deleteService: (id: string) => vm.deleteItem(id),
    getActions: (_vmInstance, tFn, handleDeleteFn): CrudAction<MergeCandidate>[] => [
      {
        label: tFn("common.edit"),
        onClick: (item: MergeCandidate) => vm.openEditModal(item),
        variant: "ghost" as const,
        icon: <Pencil className="h-4 w-4" />,
      },
      {
        label: tFn("common.delete"),
        onClick: (item: MergeCandidate) => handleDeleteFn?.(item),
        variant: "ghost" as const,
        className: "text-destructive hover:text-destructive/80",
        icon: <Trash2 className="h-4 w-4" />,
      },
    ],
  };

  return <GenericCrudView viewModel={vm} config={config} />;
});
