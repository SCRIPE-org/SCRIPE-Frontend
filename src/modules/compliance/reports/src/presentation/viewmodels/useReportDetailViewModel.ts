"use client";

import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useModuleQueryScope } from "@core/cache";
import { complianceContainer } from "@modules/compliance/di";
import { downloadBlobFile } from "@core/common/file-download";
import { useI18n } from "@core/providers/i18n-provider";
import { toast } from "@core/hooks/use-enhanced-toast";
import type { ComplianceReport } from "../../domain/entities/ComplianceReport";

/**
 * Exported type defining parameters and fields for export format configurations.
 */
export type ExportFormat = "csv" | "json" | "xlsx" | "pdf";

const FORMAT_EXTENSIONS: Record<ExportFormat, string> = {
  csv: ".csv",
  json: ".json",
  xlsx: ".xlsx",
  pdf: ".pdf",
};

/**
 * React hook/ViewModel orchestrating state and data flows for report detail view model.
 * Manages TanStack Query hooks, query cache keys, and repository fetch requests.
 */
export function useReportDetailViewModel(id: string) {
  const { t } = useI18n();
  const { reportRepository } = complianceContainer;
  const { tenantScope, isScopeReady } = useModuleQueryScope();

  const [downloadFormat, setDownloadFormat] = useState<ExportFormat>("csv");

  const query = useQuery({
    queryKey: ["compliance", "report", id, tenantScope],
    queryFn: () => reportRepository.getById(id),
    enabled: isScopeReady && Boolean(id),
    refetchInterval: (q) => {
      const r = q.state.data as ComplianceReport | undefined;
      return r?.isPending ? 5_000 : false;
    },
  });

  const downloadMutation = useMutation({
    mutationFn: async (format: ExportFormat) => {
      if (typeof reportRepository.downloadWithMeta === "function") {
        return reportRepository.downloadWithMeta(id, format);
      }
      const blob = await reportRepository.download(id, format);
      return { blob };
    },
    onSuccess: (result, format) => {
      const ext = FORMAT_EXTENSIONS[format];
      downloadBlobFile(result.blob, result.filename ?? `compliance-report-${id}${ext}`);
      toast({ title: t("common.success"), variant: "default" });
    },
    onError: () => toast({ title: t("common.error"), variant: "destructive" }),
  });

  return {
    report: query.data,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
    downloadFormat,
    setDownloadFormat,
    isDownloadingPending: downloadMutation.isPending,
    downloadExport: (format: ExportFormat) => downloadMutation.mutate(format),
  };
}
