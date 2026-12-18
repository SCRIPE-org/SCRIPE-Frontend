/* eslint-disable @typescript-eslint/no-explicit-any */
import type { ReactNode } from "react";
import { PaginationInfo } from "@core/common/pagination";

export type CrudColumnPriority = "core" | "secondary" | "detail";
export type CrudColumnAlign = "start" | "center" | "end";
export type CrudTableDensity = "compact" | "default" | "comfortable";
export type CrudSortDirection = "asc" | "desc";

export interface CrudDetailDrawerHelpers {
  close: () => void;
  onEdit?: () => void;
}

export interface CrudSavedView<TFilter = Record<string, any>> {
  id: string;
  label: ReactNode;
  count?: number;
  /** Optional active filter/sort/column snapshot applied when selected */
  filters?: TFilter;
  sortColumn?: string;
  sortDirection?: "asc" | "desc";
  groupBy?: string | null;
  visibleColumns?: string[];
  density?: CrudTableDensity;
  isDefault?: boolean;
}

export interface PaginatedResult<T> {
  items: T[];
  pagination: PaginationInfo;
}

export interface CrudState<T> {
  items: T[];
  pagination: PaginationInfo;
  loading: boolean;
  error: string | null;
  selectedItems: string[];
}

export interface BaseEntity {
  id: string;
  [key: string]: any;
}
