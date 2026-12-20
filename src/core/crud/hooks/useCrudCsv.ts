import { useCallback, useLayoutEffect, useRef, type ChangeEvent } from "react";
import { useAppStore } from "@core/store/useAppStore";
import { useCurrentTenantId } from "@core/providers/tenant-context-provider";
import type { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import type { useCrudI18n } from "./useCrudI18n";
import type { useCrudColumns } from "./useCrudColumns";
import { crudImportRows } from "../crud-import";
import { downloadBlobFile } from "@core/common/file-download";
import { buildAuthorizedDataGridExport } from "../table/dataGridFlsAndExport";

type CsvOptions<T> = Pick<
  ReturnType<typeof useCrudColumns<T>>,
  "columns" | "effectiveIsFieldRestricted"
> & {
  viewModel: {
    items?: readonly (T & Record<string, unknown>)[];
    selectedItems?: readonly string[];
    createItem?(payload: Record<string, string>): unknown;
    refreshItems?(): unknown;
  };
  resourceName?: string;
  canImport: boolean;
  feedback: Pick<ReturnType<typeof useEnhancedToast>, "operationSuccess" | "operationError">;
  t: ReturnType<typeof useCrudI18n>["t"];
};

export function useCrudCsv<T>({
  viewModel,
  columns,
  effectiveIsFieldRestricted,
  resourceName,
  canImport,
  feedback,
  t,
}: CsvOptions<T>) {
  const csvInputRef = useRef<HTMLInputElement | null>(null);
  const { operationSuccess, operationError } = feedback;
  const impersonatedTenant = useCurrentTenantId();
  const tenant = useAppStore((state) => state.user?.tenantId);
  const principal = useAppStore((state) => state.user?.id);

  // Invalidate the whole batch even if a previous scope becomes active again.
  // Already submitted writes cannot be undone by this client.
  const generation = useRef(0);
  useLayoutEffect(
    () => () => {
      generation.current += 1;
    },
    [tenant, impersonatedTenant, principal, resourceName, canImport],
  );

  const { items: exportRows, selectedItems: exportIds } = viewModel;
  const handleCsvExport = useCallback(() => {
    const items = exportRows || [];
    const { csvBlob } = buildAuthorizedDataGridExport({
      rows: items,
      columns,
      isRestricted: effectiveIsFieldRestricted,
      selectedIds: exportIds,
    });
    downloadBlobFile(csvBlob, `${resourceName || "records"}-export.csv`);
  }, [exportRows, exportIds, columns, effectiveIsFieldRestricted, resourceName]);

  const handleCsvImportFile = useCallback(
    async (event: ChangeEvent<HTMLInputElement>) => {
      const input = event.currentTarget;
      const file = input.files?.[0];
      const batch = generation.current;
      const active = () => batch === generation.current;
      try {
        if (!file || !canImport || !viewModel.createItem) return;
        const text = await file.text();
        if (!active()) return;
        let imported = false;
        for (const payload of crudImportRows(text, columns)) {
          await viewModel.createItem(payload);
          if (!active()) return;
          imported = true;
        }
        if (!imported) return;
        await viewModel.refreshItems?.();
        if (active()) operationSuccess?.(t("common.success"));
      } catch (error) {
        if (active()) {
          const message =
            error && typeof error === "object" && "message" in error ? error.message : null;
          operationError?.(typeof message === "string" && message ? message : t("common.error"));
        }
      } finally {
        input.value = "";
      }
    },
    [canImport, columns, viewModel, operationSuccess, operationError, t],
  );
  return { csvInputRef, handleCsvExport, handleCsvImportFile };
}
