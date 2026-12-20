import { useCallback } from "react";
import type { Row } from "@tanstack/react-table";
import { downloadBlobFile } from "@core/common/file-download";
import { buildAuthorizedDataGridExport } from "./dataGridFlsAndExport";
import type { TanStackCrudTableProps, DataGridColumn } from "./types";

type ExportOptions<T extends Record<string, unknown>> = Pick<
  TanStackCrudTableProps<T>,
  "exportFilename" | "tableId" | "resource" | "onExport" | "enableCsvExport" | "enableClipboardCopy"
> & {
  rows: readonly Pick<Row<T>, "original">[];
  rowIdsInOrder: readonly string[];
  orderedColumns: readonly DataGridColumn<T>[];
  isFieldRestricted: (field: unknown) => boolean;
  effectiveVisibility: Record<string, boolean>;
  effectiveSelectedIds: readonly string[];
  effectiveSelectAllMatching: boolean;
  excludedIds: readonly string[];
};

export function useDataGridExport<T extends Record<string, unknown>>({
  rows,
  rowIdsInOrder,
  orderedColumns,
  isFieldRestricted,
  effectiveVisibility,
  effectiveSelectedIds,
  effectiveSelectAllMatching,
  excludedIds,
  exportFilename,
  tableId,
  resource,
  onExport,
  enableCsvExport,
  enableClipboardCopy,
}: ExportOptions<T>) {
  const createExport = useCallback(() => {
    const sourceRows = rows.map((r) => r.original);
    return buildAuthorizedDataGridExport({
      rows: sourceRows,
      rowIds: rowIdsInOrder,
      columns: orderedColumns,
      isRestricted: isFieldRestricted,
      effectiveVisibility,
      includeHiddenColumns: false,
      selectedIds: effectiveSelectedIds,
      selectAllMatching: effectiveSelectAllMatching,
      excludedIds,
    });
  }, [
    rows,
    rowIdsInOrder,
    orderedColumns,
    isFieldRestricted,
    effectiveVisibility,
    effectiveSelectedIds,
    effectiveSelectAllMatching,
    excludedIds,
  ]);
  const handleBuiltInCsvExport = useCallback(() => {
    const { csvBlob } = createExport();
    const baseName = (exportFilename || tableId || resource || "records")
      .replace(/[^a-zA-Z0-9._-]+/g, "-")
      .replace(/^-+|-+$/g, "");
    downloadBlobFile(csvBlob, `${baseName || "records"}-export.csv`);
  }, [createExport, exportFilename, tableId, resource]);
  const handleBuiltInClipboardCopy = useCallback(() => {
    const clipboard = typeof navigator !== "undefined" ? navigator.clipboard : undefined;
    if (typeof clipboard?.writeText === "function")
      void clipboard.writeText(createExport().tsvText);
  }, [createExport]);
  const resolvedExportHandler = onExport ?? (enableCsvExport ? handleBuiltInCsvExport : undefined);
  const resolvedClipboardHandler = enableClipboardCopy ? handleBuiltInClipboardCopy : undefined;
  return { resolvedExportHandler, resolvedClipboardHandler };
}
