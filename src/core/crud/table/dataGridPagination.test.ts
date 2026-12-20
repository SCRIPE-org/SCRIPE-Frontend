import { describe, it, expect, vi } from "vitest";
import { resolveDataGridPagination, resolvePageMetrics } from "./dataGridPagination";

describe("data grid page metrics", () => {
  const onPageChange = vi.fn();
  it("prefers nested aliases over flat values and keeps callbacks", () => {
    const pagination = { page: 3, pageSize: 20, totalCount: 63, onPageChange };
    const model = resolveDataGridPagination(
      { pagination, currentPage: 6, pageSize: 10, totalCount: 500 },
      3,
    );
    expect(model.rawPagination).toBe(pagination);
    expect(model.pageRowOffset).toBe(40);
    expect(model.resolvedTotalMatchingCount).toBe(63);
    expect(resolvePageMetrics(pagination, 3).activePagesCount).toBe(4);
  });
  it("uses the same defaults for invalid flat sizes and page numbers", () => {
    const model = resolveDataGridPagination(
      { pageSize: 0, currentPage: NaN, page: 2, totalCount: 25, onPageChange },
      5,
    );
    expect(model.rawPagination).toMatchObject({
      pageSize: 10,
      currentPage: 2,
      pagesCount: 3,
      onPageChange,
    });
    expect(model.pageRowOffset).toBe(10);
  });
  it("keeps explicit zero totals and does not invent a footer", () => {
    expect(resolveDataGridPagination({ totalCount: 0 }, 7)).toEqual({
      rawPagination: undefined,
      resolvedTotalMatchingCount: 0,
      pageRowOffset: 0,
    });
    expect(
      resolveDataGridPagination({ page: 2, pageSize: 25, hidePagination: true, onPageChange }, 7),
    ).toEqual({ rawPagination: undefined, resolvedTotalMatchingCount: 7, pageRowOffset: 25 });
  });
  it("keeps the footer and row offsets aligned if only the outer props specify a page", () => {
    const model = resolveDataGridPagination(
      { pagination: { pageSize: 25, onPageChange }, page: 3, totalCount: 70 },
      20,
    );
    expect(model.pageRowOffset).toBe(50);
    expect(resolvePageMetrics(model.rawPagination!, model.resolvedTotalMatchingCount)).toEqual({
      activeCurrentPage: 3,
      itemsCount: 70,
      activePagesCount: 3,
      activePageSize: 25,
    });
  });
});
