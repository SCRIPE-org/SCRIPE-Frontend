"use client";

import React from "react";
import {
  Pagination as PaginationNav,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
} from "@core/ui/pagination";
import GenericSelect from "../components/generic-select";
import { useCrudI18n } from "../hooks/useCrudI18n";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Skeleton } from "@core/ui/skeleton";
import { cn, resolveIntlLocale } from "@core/common/utils";
import styles from "./datagrid.module.css";
import { resolvePageSizeOptions } from "./dataGridUtils";
import type { TanStackCrudTablePagination } from "./types";

export interface DataGridFooterProps {
  pagination: TanStackCrudTablePagination;
  fallbackItemCount: number;
  /** True while initial data is loading — replaces `"0–0 of 0"` with a skeleton placeholder. */
  loading?: boolean;
}

/**
 * Fused bottom footer attached directly to `[data-scripe-grid-surface]` via
 * `border-t border-nx-line`. Renders concise `X–Y of Z` summary, `Rows per page`
 * selector, and compact `< [1] 2 ... N >` pagination controls with lime active highlight
 * and `>= 44x44px` hit areas on `<= 1180px` & coarse-pointer devices.
 */
export function DataGridFooter({
  pagination,
  fallbackItemCount,
  loading = false,
}: DataGridFooterProps) {
  const { t, direction, language } = useCrudI18n();
  const intlLocale = resolveIntlLocale(language);

  const itemsCount = Number.isFinite(pagination.itemsCount)
    ? Math.max(0, pagination.itemsCount!)
    : Number.isFinite(pagination.totalCount)
      ? Math.max(0, pagination.totalCount!)
      : fallbackItemCount;
  const activePageSize =
    Number.isFinite(pagination.pageSize) && pagination.pageSize > 0 ? pagination.pageSize : 10;
  const activeCurrentPage =
    Number.isFinite(pagination.currentPage) && pagination.currentPage! > 0
      ? pagination.currentPage!
      : Number.isFinite(pagination.page) && pagination.page! > 0
        ? pagination.page!
        : 1;
  const activePagesCount =
    Number.isFinite(pagination.pagesCount) && pagination.pagesCount! > 0
      ? pagination.pagesCount!
      : Math.max(1, Math.ceil(itemsCount / activePageSize));

  const isFirstPage = activeCurrentPage <= 1;
  const isLastPage = activeCurrentPage >= activePagesCount;

  const pageNumbers: (number | string)[] = [];
  if (activePagesCount <= 5) {
    for (let i = 1; i <= activePagesCount; i++) {
      pageNumbers.push(i);
    }
  } else if (activeCurrentPage <= 3) {
    for (let i = 1; i <= 4; i++) pageNumbers.push(i);
    pageNumbers.push("...");
    pageNumbers.push(activePagesCount);
  } else if (activeCurrentPage >= activePagesCount - 2) {
    pageNumbers.push(1);
    pageNumbers.push("...");
    for (let i = activePagesCount - 3; i <= activePagesCount; i++) pageNumbers.push(i);
  } else {
    pageNumbers.push(1);
    pageNumbers.push("...");
    for (let i = activeCurrentPage - 1; i <= activeCurrentPage + 1; i++) {
      pageNumbers.push(i);
    }
    pageNumbers.push("...");
    pageNumbers.push(activePagesCount);
  }

  const startResult = itemsCount === 0 ? 0 : (activeCurrentPage - 1) * activePageSize + 1;
  const endResult = itemsCount === 0 ? 0 : Math.min(activeCurrentPage * activePageSize, itemsCount);

  const isInitialFooterLoading = Boolean(loading && itemsCount === 0);

  return (
    <div
      data-testid="datagrid-footer"
      className="flex flex-wrap items-center justify-between gap-2 border-t border-nx-line bg-nx-surface px-4 py-2.5"
    >
      {isInitialFooterLoading ? (
        <Skeleton shape="text" className="h-3.5 w-24" />
      ) : (
        <p className="text-xs font-medium text-nx-ink-2 tabular-nums">
          <span dir="ltr">
            {itemsCount === 0
              ? "0–0"
              : `${startResult.toLocaleString(intlLocale)}–${endResult.toLocaleString(intlLocale)}`}
          </span>{" "}
          {t("table.of", { defaultValue: "of" })}{" "}
          <span dir="ltr">{itemsCount.toLocaleString(intlLocale)}</span>
        </p>
      )}

      <div className="ms-auto flex items-center gap-3">
        {pagination.onPageSizeChange && (
          <div className="flex items-center gap-2">
            <span className="hidden text-xs text-nx-ink-3 sm:inline">
              {t("table.rowsPerPage", { defaultValue: "Rows per page" })}
            </span>
            <GenericSelect
              type="single"
              aria-label={t("table.rowsPerPage", { defaultValue: "Rows per page" })}
              options={resolvePageSizeOptions(pagination.pageSizeOptions, activePageSize).map(
                (size) => ({
                  value: String(size),
                  label: String(size),
                }),
              )}
              value={String(activePageSize)}
              onValueChange={(v: string | string[]) =>
                pagination.onPageSizeChange?.(Number(typeof v === "string" ? v : v[0]))
              }
              className={cn(
                "h-8 w-auto min-w-[64px] max-w-[96px] text-center text-xs font-medium tabular-nums",
                styles.touchRowTarget,
              )}
              allowClear={false}
            />
          </div>
        )}

        <PaginationNav className="mx-0 w-auto justify-end">
          <PaginationContent className="flex-nowrap gap-1">
            <PaginationItem>
              <PaginationLink
                href="#"
                aria-label={t("table.previousPage", { defaultValue: "Previous page" })}
                aria-disabled={isFirstPage || undefined}
                tabIndex={isFirstPage ? -1 : undefined}
                className={cn("h-8 w-8 border-nx-line", styles.touchTarget)}
                onClick={(e) => {
                  e.preventDefault();
                  if (isFirstPage) return;
                  pagination.onPageChange(activeCurrentPage - 1);
                }}
              >
                {direction === "rtl" ? (
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                )}
              </PaginationLink>
            </PaginationItem>

            {pageNumbers.map((pageItem, index) => {
              if (pageItem === "...") {
                return (
                  <PaginationItem key={`ellipsis-${index}`}>
                    <PaginationEllipsis className="h-8 w-6" />
                  </PaginationItem>
                );
              }

              const pageNum = pageItem as number;
              const isCurrent = pageNum === activeCurrentPage;

              return (
                <PaginationItem key={pageNum}>
                  <PaginationLink
                    href="#"
                    isActive={isCurrent}
                    aria-current={isCurrent ? "page" : undefined}
                    className={cn("h-8 w-8 text-xs tabular-nums", styles.touchTarget)}
                    onClick={(e) => {
                      e.preventDefault();
                      if (isCurrent) return;
                      pagination.onPageChange(pageNum);
                    }}
                  >
                    <bdi dir="ltr">{pageNum}</bdi>
                  </PaginationLink>
                </PaginationItem>
              );
            })}

            <PaginationItem>
              <PaginationLink
                href="#"
                aria-label={t("table.nextPage", { defaultValue: "Next page" })}
                aria-disabled={isLastPage || undefined}
                tabIndex={isLastPage ? -1 : undefined}
                className={cn("h-8 w-8 border-nx-line", styles.touchTarget)}
                onClick={(e) => {
                  e.preventDefault();
                  if (isLastPage) return;
                  pagination.onPageChange(activeCurrentPage + 1);
                }}
              >
                {direction === "rtl" ? (
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                )}
              </PaginationLink>
            </PaginationItem>
          </PaginationContent>
        </PaginationNav>
      </div>
    </div>
  );
}
