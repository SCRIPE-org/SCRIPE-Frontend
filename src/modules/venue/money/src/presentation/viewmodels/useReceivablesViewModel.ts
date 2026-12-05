"use client";

import { useCallback, useEffect, useState } from "react";
import { getVenueContainer } from "@modules/venue/di";
import type { MoneyInvoice } from "../../domain/entities/Money";
import { aggregateReceivablesByCurrency } from "../components/receivables/receivablesFormatters";

/**
 * Filter tab options for client-side refinement on the loaded receivables page.
 */
export type ReceivablesStatusFilter = "all" | "outstanding" | "paid" | "partiallyPaid";

const DEFAULT_PAGE_SIZE = 100;

function matchesStatusFilter(
  invoice: MoneyInvoice,
  statusFilter: ReceivablesStatusFilter,
): boolean {
  if (statusFilter === "all") return true;
  if (statusFilter === "outstanding") return invoice.outstandingAmount > 0;
  if (statusFilter === "paid") {
    return invoice.status === "Paid" || (invoice.outstandingAmount === 0 && invoice.paidAmount > 0);
  }
  return (
    invoice.status === "PartiallyPaid" || (invoice.outstandingAmount > 0 && invoice.paidAmount > 0)
  );
}

function filterInvoices(
  invoices: MoneyInvoice[],
  statusFilter: ReceivablesStatusFilter,
  searchQuery: string,
  initialReservationId?: string | null,
): MoneyInvoice[] {
  let list = invoices;

  if (initialReservationId) {
    list = list.filter((i) => i.reservationId === initialReservationId);
  }

  if (statusFilter !== "all") {
    list = list.filter((i) => matchesStatusFilter(i, statusFilter));
  }

  const trimmedSearch = searchQuery.trim().toLowerCase();
  if (trimmedSearch) {
    list = list.filter(
      (i) =>
        i.invoiceNumber?.toLowerCase().includes(trimmedSearch) ||
        (i.payerDisplayName && i.payerDisplayName.toLowerCase().includes(trimmedSearch)) ||
        (i.reservationId && i.reservationId.toLowerCase().includes(trimmedSearch)),
    );
  }

  return list;
}

/**
 * ViewModel hook for Venue Customer Receivables & Invoices.
 * Mediates between the Venue DI moneyRepository and GenericCrudView presentation.
 */
export function useReceivablesViewModel(
  canView: boolean,
  fallbackError: string,
  initialReservationId?: string | null,
) {
  const { moneyRepository } = getVenueContainer();
  const [rawItems, setRawItems] = useState<MoneyInvoice[] | null>(null);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(DEFAULT_PAGE_SIZE);
  const [isFetching, setIsFetching] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<ReceivablesStatusFilter>("all");
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<string | undefined>(undefined);
  const [sortDirection, setSortDirection] = useState<"asc" | "desc" | undefined>(undefined);

  const load = useCallback(
    async (
      targetPage = page,
      targetPageSize = pageSize,
      targetSortBy = sortBy,
      targetSortDirection = sortDirection,
    ) => {
      setError(null);
      setIsFetching(true);
      try {
        const filter =
          initialReservationId || targetSortBy
            ? {
                ...(initialReservationId ? { reservationId: initialReservationId } : {}),
                ...(targetSortBy
                  ? { sortBy: targetSortBy, sortDirection: targetSortDirection ?? "asc" }
                  : {}),
              }
            : undefined;
        const pageRes = await moneyRepository.getInvoices(targetPage, targetPageSize, filter);
        setRawItems(pageRes.items ?? []);
        setTotalCount(pageRes.totalCount ?? pageRes.items?.length ?? 0);
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : fallbackError);
      } finally {
        setIsFetching(false);
      }
    },
    [fallbackError, initialReservationId, moneyRepository, page, pageSize, sortBy, sortDirection],
  );

  useEffect(() => {
    if (!canView) return;
    const timer = setTimeout(() => {
      void load(page, pageSize, sortBy, sortDirection);
    }, 0);
    return () => clearTimeout(timer);
  }, [canView, load, page, pageSize, sortBy, sortDirection]);

  const loadedItems = rawItems ?? [];
  const scopedItems = initialReservationId
    ? loadedItems.filter((i) => i.reservationId === initialReservationId)
    : loadedItems;
  const currencyTotals = aggregateReceivablesByCurrency(loadedItems);
  const filteredItems = filterInvoices(
    loadedItems,
    statusFilter,
    searchQuery,
    initialReservationId,
  );
  const statusCounts: Record<ReceivablesStatusFilter, number> = {
    all: scopedItems.length,
    outstanding: scopedItems.filter((i) => matchesStatusFilter(i, "outstanding")).length,
    partiallyPaid: scopedItems.filter((i) => matchesStatusFilter(i, "partiallyPaid")).length,
    paid: scopedItems.filter((i) => matchesStatusFilter(i, "paid")).length,
  };
  const totalOutstandingCount = loadedItems.filter((i) =>
    matchesStatusFilter(i, "outstanding"),
  ).length;
  const loadedCount = loadedItems.length;
  const pagesCount = Math.max(1, Math.ceil(totalCount / pageSize));
  const hasActiveFilters = Boolean(
    searchQuery.trim() || statusFilter !== "all" || initialReservationId,
  );

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage);
  };

  const handlePageSizeChange = (nextSize: number) => {
    setPageSize(nextSize);
    setPage(1);
  };

  const handleSortChange = useCallback((column: string, direction: "asc" | "desc") => {
    setSortBy(column);
    setSortDirection(direction);
    setPage(1);
  }, []);

  const resetFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
  };

  const refresh = () => load(page, pageSize, sortBy, sortDirection);

  return {
    // GenericCrudView & backward-compatible data properties
    items: filteredItems,
    rawItems,
    filteredItems,
    error,
    loading: canView && ((rawItems === null && error === null) || isFetching),
    load,
    refresh,
    refreshItems: refresh,
    searchQuery,
    setSearchQuery,
    searchValue: searchQuery,
    handleSearchChange: setSearchQuery,
    statusFilter,
    setStatusFilter,
    statusCounts,
    resetFilters,
    hasActiveFilters,
    currencyTotals,
    totalOutstandingCount,
    totalCount,
    loadedCount,
    isPartial: totalCount > loadedCount || filteredItems.length !== loadedCount,
    sortBy,
    sortDirection,
    handleSortChange,

    // GenericCrudView pagination & adapter compatibility
    pagination: {
      page,
      currentPage: page,
      pageSize,
      itemsCount: totalCount,
      pagesCount,
      totalCount,
      totalPages: pagesCount,
      hasNextPage: page < pagesCount,
      hasPreviousPage: page > 1,
      onPageChange: handlePageChange,
      onPageSizeChange: handlePageSizeChange,
      pageSizeOptions: [25, 50, 100],
    },
    changePage: handlePageChange,
    changePageSize: handlePageSizeChange,
    selectedItems,
    setSelectedItems,
    isCreateModalOpen: false,
    setIsCreateModalOpen: () => {},
    isEditModalOpen: false,
    setIsEditModalOpen: () => {},
    viewModalOpen: false,
    setViewModalOpen: () => {},
    editingItem: null,
    viewItem: null,
    openEditModal: () => {},
    closeEditModal: () => {},
    openViewModal: () => {},
    closeViewModal: () => {},
  };
}
