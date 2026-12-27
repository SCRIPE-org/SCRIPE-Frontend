import { useMemo } from "react";
import { useIsFieldRestricted } from "@core/hooks/use-restricted-fields";
import type { CrudColumn } from "../crud-columns-actions";
import type { CrudConfig } from "../crud-config";
import {
  encodeCustomFieldName,
  isCrudFieldRestricted,
  useCustomFieldColumns,
} from "../customFieldsExtension";
import {
  createDataGridFieldRestrictionChecker,
  filterAuthorizedDataGridColumns,
} from "../table/dataGridFlsAndExport";

const emptyColumns: never[] = [];

/** Keep field access tied to the owning screen, including for custom fields. */
export function useCrudColumns<T>(
  config:
    | Pick<
        CrudConfig<T>,
        | "columns"
        | "resource"
        | "entityTypeKey"
        | "customTableProps"
        | "typedCustomFieldRestrictions"
      >
    | undefined,
  propColumns: CrudColumn<T>[] | undefined,
  items: readonly ({ id?: unknown } | null | undefined)[] | undefined,
) {
  const baseColumns = config?.columns ?? propColumns ?? emptyColumns;
  // The extension deduplicates requests by ID set across page and sort changes.
  const ownerIds = (items ?? [])
    .map((item) => item?.id)
    .filter((id): id is string => typeof id === "string" && id.length > 0);
  const { columns: customColumns } = useCustomFieldColumns(config?.entityTypeKey, ownerIds);
  const isFieldRestricted = useIsFieldRestricted(config?.resource);
  const explicitRestrictedFields = config?.customTableProps?.restrictedFields;
  const effectiveIsFieldRestricted = useMemo(
    () =>
      createDataGridFieldRestrictionChecker({
        isResourceFieldRestricted: isFieldRestricted,
        explicitRestrictedFields,
      }),
    [isFieldRestricted, explicitRestrictedFields],
  );

  // Empty pages and derived renderers must retain the same authorized columns.
  const typed = config?.typedCustomFieldRestrictions;
  const columns = useMemo(() => {
    // Bulk results carry raw keys. Check the custom subset before a native
    // column with the same name becomes indistinguishable from it.
    const visibleCustom = typed
      ? customColumns.filter(
          (column) =>
            !isCrudFieldRestricted(
              encodeCustomFieldName(String(column.key)),
              effectiveIsFieldRestricted,
              true,
            ),
        )
      : customColumns;
    return filterAuthorizedDataGridColumns<T>(
      [...baseColumns, ...visibleCustom],
      effectiveIsFieldRestricted,
    );
  }, [baseColumns, customColumns, effectiveIsFieldRestricted, typed]);
  return { columns, isFieldRestricted, effectiveIsFieldRestricted };
}
