"use client";
import { useMemo } from "react";
import { useIsFieldRestricted } from "@core/hooks/use-restricted-fields";
import {
  createDataGridFieldRestrictionChecker,
  filterAuthorizedDataGridColumns,
  filterAuthorizedFilterChips,
  filterAuthorizedFilterFields,
  sanitizeFilterGroupForFls,
} from "./dataGridFlsAndExport";
import type { TanStackCrudTableProps } from "./types";

type AccessProps<T> = Pick<
  TanStackCrudTableProps<T>,
  "resource" | "restrictedFields" | "columns" | "filterFields" | "activeFilterChips" | "filterGroup"
>;
export function useDataGridAccess<T>({
  resource,
  restrictedFields,
  columns,
  filterFields,
  activeFilterChips,
  filterGroup,
}: AccessProps<T>) {
  // Defense-in-depth Field-Level Security (FLS) predicate
  const resourceFieldRestricted = useIsFieldRestricted(resource);
  const isFieldRestricted = useMemo(
    () =>
      createDataGridFieldRestrictionChecker({
        isResourceFieldRestricted: resourceFieldRestricted,
        explicitRestrictedFields: restrictedFields,
      }),
    [resourceFieldRestricted, restrictedFields],
  );

  // Strip unauthorized FLS columns BEFORE any table, picker, sort, group, search, or export logic runs
  const authorizedColumns = useMemo(
    () => filterAuthorizedDataGridColumns(columns, isFieldRestricted),
    [columns, isFieldRestricted],
  );

  const authorizedFilterFields = useMemo(
    () => filterAuthorizedFilterFields(filterFields, isFieldRestricted),
    [filterFields, isFieldRestricted],
  );

  const authorizedFilterChips = useMemo(
    () => filterAuthorizedFilterChips(activeFilterChips, isFieldRestricted),
    [activeFilterChips, isFieldRestricted],
  );

  const sanitizedFilterGroup = useMemo(
    () =>
      filterGroup ? sanitizeFilterGroupForFls(filterGroup, null, isFieldRestricted) : undefined,
    [filterGroup, isFieldRestricted],
  );

  return {
    isFieldRestricted,
    authorizedColumns,
    authorizedFilterFields,
    authorizedFilterChips,
    sanitizedFilterGroup,
  };
}
