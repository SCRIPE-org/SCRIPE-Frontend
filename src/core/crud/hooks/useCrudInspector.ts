import { useCallback, useEffect, useState } from "react";
import type { CrudConfig } from "../crud-config";

function rowId(item: unknown) {
  return (item as { id?: unknown } | null)?.id;
}

/** Only an explicit selection may open the sheet. The desktop preview can default to the first row. */
export function useCrudInspector<T>(
  config:
    | Pick<
        CrudConfig<T>,
        "layoutPreset" | "selectedRowId" | "onRowSelect" | "autoSelectFirstInSplit"
      >
    | undefined,
  items: readonly T[] | undefined,
) {
  const [splitSelectedId, setSplitSelectedId] = useState<string | null>(null);
  const isBelowLg = useIsBelowLg();
  const isOperationalSplit = config?.layoutPreset === "operational-split";
  const hasControlledRowSelection = config?.selectedRowId !== undefined;
  const activeSplitRowId = hasControlledRowSelection
    ? (config?.selectedRowId ?? null)
    : splitSelectedId;
  const onRowSelect = config?.onRowSelect;

  const handleOperationalRowClick = useCallback(
    (item: T) => {
      const nextId = String(rowId(item) ?? "");
      if (!hasControlledRowSelection) {
        setSplitSelectedId(nextId || null);
      }
      onRowSelect?.(item);
    },
    [hasControlledRowSelection, onRowSelect],
  );

  const handleClearOperationalSelection = useCallback(() => {
    if (!hasControlledRowSelection) {
      setSplitSelectedId(null);
    }
    onRowSelect?.(null);
  }, [hasControlledRowSelection, onRowSelect]);

  const explicitSelectedSplitItem =
    isOperationalSplit && activeSplitRowId != null
      ? (items?.find((row) => String(rowId(row)) === String(activeSplitRowId)) ?? null)
      : null;
  const desktopInspectorItem =
    explicitSelectedSplitItem ??
    (isOperationalSplit && config?.autoSelectFirstInSplit !== false ? (items?.[0] ?? null) : null);
  return {
    splitSelectedId,
    setSplitSelectedId,
    isBelowLg,
    isOperationalSplit,
    handleOperationalRowClick,
    handleClearOperationalSelection,
    explicitSelectedSplitItem,
    desktopInspectorItem,
    selectedRowId: desktopInspectorItem ? String(rowId(desktopInspectorItem) ?? "") : null,
  };
}

function useIsBelowLg(): boolean {
  const [isBelowLg, setIsBelowLg] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }
    const mql = window.matchMedia("(max-width: 1023px)");
    const sync = () => setIsBelowLg(mql.matches);
    sync();
    if (typeof mql.addEventListener === "function") {
      mql.addEventListener("change", sync);
      return () => mql.removeEventListener("change", sync);
    }
    mql.addListener?.(sync);
    return () => mql.removeListener?.(sync);
  }, []);

  return isBelowLg;
}
