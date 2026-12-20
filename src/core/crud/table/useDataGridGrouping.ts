import { useCallback, useState } from "react";
import type { TanStackCrudTableProps } from "./types";

type GroupingOptions<T extends Record<string, unknown>> = Pick<
  TanStackCrudTableProps<T>,
  "groupBy" | "onGroupByChange"
> & {
  authorizedColumns: readonly { key: string }[];
  isFieldRestricted: (key: string) => boolean;
  queryScope: string;
};

export function useDataGridGrouping<T extends Record<string, unknown>>({
  groupBy,
  onGroupByChange,
  authorizedColumns,
  isFieldRestricted,
  queryScope,
}: GroupingOptions<T>) {
  const [internalGroupBy, setInternalGroupBy] = useState<string | null>(null);
  const canGroup = useCallback(
    (key: string) => !isFieldRestricted(key) && authorizedColumns.some((col) => col.key === key),
    [isFieldRestricted, authorizedColumns],
  );
  const field = groupBy === undefined ? internalGroupBy : groupBy;
  const activeGroupBy = field && canGroup(field) ? field : null;
  const scope = JSON.stringify([queryScope, activeGroupBy]);
  const [collapse, setCollapse] = useState(() => ({ scope, keys: new Set<string>() }));
  if (collapse.scope !== scope) setCollapse({ scope, keys: new Set<string>() });
  const handleGroupByChange = useCallback(
    (key: string | null) => {
      if (key && !canGroup(key)) return;
      if (groupBy === undefined) setInternalGroupBy(key);
      setCollapse({ scope, keys: new Set<string>() });
      onGroupByChange?.(key);
    },
    [canGroup, groupBy, onGroupByChange, scope],
  );
  const toggleGroup = useCallback((key: string) => {
    setCollapse((prev) => {
      const keys = new Set(prev.keys);
      if (keys.has(key)) keys.delete(key);
      else keys.add(key);
      return { ...prev, keys };
    });
  }, []);
  return { activeGroupBy, handleGroupByChange, collapsedGroups: collapse.keys, toggleGroup };
}
