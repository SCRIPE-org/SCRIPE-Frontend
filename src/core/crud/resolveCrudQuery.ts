import type { PaginationInfo } from "@core/common/pagination";
import type { GenericCrudViewProps } from "./components/generic-crud-view-props";
import type { TanStackCrudTableProps, TanStackCrudTablePagination } from "./table/types";

type Search = NonNullable<GenericCrudViewProps<unknown>["search"]>;
type SortOptions = Pick<
  TanStackCrudTableProps<unknown>,
  "sortColumn" | "sortDirection" | "onSortChange"
>;

interface QueryModel {
  items?: readonly unknown[];
  pagination?: PaginationInfo;
  changePage: TanStackCrudTablePagination["onPageChange"];
  changePageSize?: TanStackCrudTablePagination["onPageSizeChange"];
  searchValue?: string;
  handleSearchChange?: Search["onChange"];
  searchInputRef?: Search["inputRef"];
  handleSortChange?: SortOptions["onSortChange"];
  sortBy?: string;
  sortDirection?: SortOptions["sortDirection"];
}

function resolvePagination(
  direct: GenericCrudViewProps<unknown>["pagination"],
  configured: boolean,
  model: QueryModel,
): TanStackCrudTablePagination | undefined {
  const raw =
    direct ??
    (configured && model.pagination && Number.isFinite(model.pagination.page)
      ? {
          ...model.pagination,
          onPageChange: model.changePage,
          onPageSizeChange: model.changePageSize,
        }
      : undefined);
  if (!raw) return undefined;

  const itemsCount = Number.isFinite(raw.itemsCount)
    ? Math.max(0, raw.itemsCount)
    : (model.items?.length ?? 0);
  const pageSize =
    Number.isFinite(raw.pageSize) && raw.pageSize > 0 ? raw.pageSize : Math.max(itemsCount, 10);
  const page = Number.isFinite(raw.page) && raw.page > 0 ? raw.page : 1;
  const pagesCount =
    Number.isFinite(raw.pagesCount) && raw.pagesCount > 0
      ? raw.pagesCount
      : Math.max(1, Math.ceil(itemsCount / pageSize));
  return { ...raw, page, currentPage: page, itemsCount, pageSize, pagesCount };
}

export function resolveCrudQuery<T>(
  { config, search, pagination }: Pick<GenericCrudViewProps<T>, "config" | "search" | "pagination">,
  model: QueryModel,
) {
  const placeholder = config?.searchConfig?.placeholder;
  return {
    pagination: resolvePagination(pagination, Boolean(config), model),
    search: search
      ? { ...search, placeholder: search.placeholder ?? placeholder }
      : config && config.searchConfig?.enabled !== false
        ? {
            value: model.searchValue,
            onChange: model.handleSearchChange,
            inputRef: model.searchInputRef,
            placeholder,
          }
        : undefined,
  };
}

/** Applied after table overrides so client sorting cannot also trigger a server request. */
export function resolveCrudSorting(
  clientSide: boolean,
  custom: SortOptions | undefined,
  model: Pick<QueryModel, "handleSortChange" | "sortBy" | "sortDirection">,
): SortOptions {
  const server = typeof model.handleSortChange === "function" ? model : undefined;
  return {
    sortColumn: clientSide ? undefined : (custom?.sortColumn ?? server?.sortBy),
    sortDirection: clientSide ? undefined : (custom?.sortDirection ?? server?.sortDirection),
    onSortChange: clientSide ? undefined : (custom?.onSortChange ?? server?.handleSortChange),
  };
}
