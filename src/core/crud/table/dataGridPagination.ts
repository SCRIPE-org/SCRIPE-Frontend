import type { TanStackCrudTablePagination, TanStackCrudTableProps } from "./types";

type PageInputs = Pick<
  TanStackCrudTableProps,
  | "hidePagination"
  | "pagination"
  | "currentPage"
  | "page"
  | "pageSize"
  | "totalCount"
  | "onPageChange"
  | "onPageSizeChange"
  | "pageSizeOptions"
>;

function positive(value: number | undefined): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}
function count(value: number | undefined, fallback: number) {
  return typeof value === "number" && Number.isFinite(value) ? Math.max(0, value) : fallback;
}

/** One page model for footer labels, ARIA row numbers, and bulk action counts. */
export function resolvePageMetrics(
  pagination: Partial<TanStackCrudTablePagination>,
  fallbackItemCount: number,
) {
  const itemsCount = count(pagination.itemsCount, count(pagination.totalCount, fallbackItemCount));
  const activePageSize = positive(pagination.pageSize) ? pagination.pageSize : 10;
  const activeCurrentPage = positive(pagination.currentPage)
    ? pagination.currentPage
    : positive(pagination.page)
      ? pagination.page
      : 1;
  const activePagesCount = positive(pagination.pagesCount)
    ? pagination.pagesCount
    : Math.max(1, Math.ceil(itemsCount / activePageSize));
  return { itemsCount, activePageSize, activeCurrentPage, activePagesCount };
}

export function resolveDataGridPagination(
  {
    hidePagination,
    pagination,
    currentPage,
    page,
    pageSize,
    totalCount,
    onPageChange,
    onPageSizeChange,
    pageSizeOptions,
  }: PageInputs,
  filteredCount: number,
) {
  const nested = hidePagination ? undefined : pagination;
  const pageInputs =
    nested &&
    nested.currentPage === undefined &&
    nested.page === undefined &&
    (currentPage !== undefined || page !== undefined)
      ? { ...nested, currentPage, page }
      : nested;
  const metrics = resolvePageMetrics(
    pageInputs ?? { currentPage, page, pageSize },
    count(totalCount, filteredCount),
  );
  const rawPagination = hidePagination
    ? undefined
    : (pageInputs ??
      (onPageChange
        ? {
            currentPage: metrics.activeCurrentPage,
            pageSize: metrics.activePageSize,
            itemsCount: metrics.itemsCount,
            pagesCount: metrics.activePagesCount,
            onPageChange,
            onPageSizeChange,
            pageSizeOptions,
          }
        : undefined));
  return {
    rawPagination,
    resolvedTotalMatchingCount: metrics.itemsCount,
    pageRowOffset: (metrics.activeCurrentPage - 1) * metrics.activePageSize,
  };
}
