"use client";

import { useState, useMemo, useCallback } from "react";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { getCrmContainer } from "@modules/crm/di";
import type { CrmOpportunity } from "../../domain/entities/OpportunityEntity";
import {
  countActiveOpportunityFilters,
  filterOpportunitiesLocally,
  type OpportunityDrawerFilters,
} from "../utils/opportunityShowcaseHelpers";

function escapeCsvCell(raw: unknown): string {
  const str = String(raw ?? "");
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

function exportOpportunitiesCsv(
  items: readonly CrmOpportunity[],
  selectedIds: readonly string[],
): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  const idSet = new Set(selectedIds);
  const selected = items.filter((item) => idSet.has(item.id));
  if (selected.length === 0) return;
  const headers = [
    "Title",
    "Stage",
    "Status",
    "Amount",
    "Currency",
    "CloseDate",
    "Owner",
    "Source",
  ];
  const rows = selected.map((o) => [
    escapeCsvCell(o.title),
    escapeCsvCell(o.stageLabelEnSnapshot || o.stageKey),
    escapeCsvCell(o.status),
    escapeCsvCell(o.estimatedAmount),
    escapeCsvCell(o.currencyCode),
    escapeCsvCell(o.targetCloseDate ?? ""),
    escapeCsvCell(o.ownerDisplayName ?? ""),
    escapeCsvCell(o.directCreateSource ?? ""),
  ]);
  const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\r\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `crm-opportunities-selected-${selected.length}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

const DEFAULT_SOURCES = [
  "ManualDirect",
  "LeadConversion",
  "InboundWeb",
  "Partner",
  "Referral",
  "Outbound",
];

/** Coordinates Opportunities right-side attribute filter state and bulk selection mutations. */
export function useOpportunitiesBulkAndFilterState(params: {
  items: CrmOpportunity[];
  totalCount: number;
  stageFilter: string | undefined;
  statusFilter: CrmOpportunity["status"] | undefined;
  onStageFilterChange: (stage?: string) => void;
  onStatusFilterChange: (status?: CrmOpportunity["status"]) => void;
  setSelectedItems: (ids: string[]) => void;
  refresh: () => Promise<unknown>;
  t: (key: string, params?: Record<string, string | number>) => string;
}) {
  const {
    items,
    totalCount,
    stageFilter,
    statusFilter,
    onStageFilterChange,
    onStatusFilterChange,
    setSelectedItems,
    refresh,
    t,
  } = params;
  const toast = useEnhancedToast();
  const [drawerFilters, setDrawerFilters] = useState<OpportunityDrawerFilters>({});
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);
  const [bulkAssignIds, setBulkAssignIds] = useState<string[] | null>(null);
  const [bulkStageIds, setBulkStageIds] = useState<string[] | null>(null);
  const [isBulkSubmitting, setIsBulkSubmitting] = useState(false);

  const filteredItems = useMemo(
    () => filterOpportunitiesLocally(items, drawerFilters),
    [items, drawerFilters],
  );
  const hasLocalFilter =
    drawerFilters.minAmount !== undefined ||
    drawerFilters.maxAmount !== undefined ||
    Boolean(drawerFilters.source) ||
    Boolean(drawerFilters.closeWindow);
  const effectiveTotalCount = hasLocalFilter ? filteredItems.length : totalCount;

  const activeFilterCount = useMemo(
    () => countActiveOpportunityFilters(stageFilter, statusFilter, drawerFilters),
    [stageFilter, statusFilter, drawerFilters],
  );

  const availableSources = useMemo(() => {
    const set = new Set<string>(DEFAULT_SOURCES);
    for (const item of items) {
      if (item.directCreateSource) set.add(item.directCreateSource);
    }
    return Array.from(set);
  }, [items]);

  const handleApplyDrawerFilters = useCallback(
    (nextStage: string | undefined, nextFilters: OpportunityDrawerFilters) => {
      onStageFilterChange(nextStage);
      setDrawerFilters(nextFilters);
    },
    [onStageFilterChange],
  );

  const handleResetDrawerFilters = useCallback(() => {
    onStageFilterChange(undefined);
    onStatusFilterChange(undefined);
    setDrawerFilters({});
  }, [onStageFilterChange, onStatusFilterChange]);

  const handleBulkAssignSubmit = useCallback(
    async (
      ownerUserId: string,
      ownerTeamId?: string,
      assignmentReason?: string,
    ): Promise<boolean> => {
      if (!bulkAssignIds || bulkAssignIds.length === 0) return false;
      setIsBulkSubmitting(true);
      const repo = getCrmContainer().opportunityRepository;
      let successCount = 0;
      let failedCount = 0;
      for (const id of bulkAssignIds) {
        const opp = items.find((o) => o.id === id);
        try {
          await repo.assignOwner({
            opportunityId: id,
            ownerUserId,
            ownerTeamId,
            assignmentReason: assignmentReason?.trim() || undefined,
            expectedRowVersion: opp?.rowVersion,
          });
          successCount += 1;
        } catch {
          failedCount += 1;
        }
      }
      setIsBulkSubmitting(false);
      if (successCount > 0) {
        toast.success(
          t("crmOpportunities.bulk.assignSuccess", {
            count: successCount,
            defaultValue: `Updated owner on ${successCount} opportunities.`,
          }),
        );
        if (failedCount > 0) {
          toast.error(
            t("crmOpportunities.bulk.partialError", {
              defaultValue: "Some selected opportunities could not be updated.",
            }),
          );
        }
        setSelectedItems([]);
        await refresh();
      } else {
        toast.error(
          t("crmOpportunities.bulk.partialError", {
            defaultValue: "Some selected opportunities could not be updated.",
          }),
        );
      }
      return successCount > 0 && failedCount === 0;
    },
    [bulkAssignIds, items, refresh, setSelectedItems, t, toast],
  );

  const handleBulkStageSubmit = useCallback(
    async (targetStageKey: string): Promise<boolean> => {
      if (!bulkStageIds || bulkStageIds.length === 0) return false;
      setIsBulkSubmitting(true);
      const repo = getCrmContainer().opportunityRepository;
      let successCount = 0;
      for (const id of bulkStageIds) {
        const opp = items.find((o) => o.id === id);
        if (opp && opp.status !== "Open") continue;
        try {
          await repo.moveStage({
            opportunityId: id,
            targetStageKey,
            expectedRowVersion: opp?.rowVersion,
          });
          successCount += 1;
        } catch {
          // Continue applying remaining items cleanly
        }
      }
      setIsBulkSubmitting(false);
      if (successCount > 0) {
        toast.success(
          t("crmOpportunities.bulk.stageSuccess", {
            count: successCount,
            defaultValue: `Updated stage on ${successCount} opportunities.`,
          }),
        );
        setSelectedItems([]);
        await refresh();
      } else {
        toast.error(
          t("crmOpportunities.bulk.partialError", {
            defaultValue: "Some selected opportunities could not be updated.",
          }),
        );
      }
      return successCount > 0;
    },
    [bulkStageIds, items, refresh, setSelectedItems, t, toast],
  );

  const handleExportSelected = useCallback(
    async (selectedIds: string[]) => {
      exportOpportunitiesCsv(filteredItems, selectedIds);
    },
    [filteredItems],
  );

  return {
    drawerFilters,
    setDrawerFilters,
    isFiltersOpen,
    setIsFiltersOpen,
    filteredItems,
    effectiveTotalCount,
    activeFilterCount,
    availableSources,
    bulkAssignIds,
    setBulkAssignIds,
    bulkStageIds,
    setBulkStageIds,
    isBulkSubmitting,
    handleApplyDrawerFilters,
    handleResetDrawerFilters,
    handleBulkAssignSubmit,
    handleBulkStageSubmit,
    handleExportSelected,
  };
}
