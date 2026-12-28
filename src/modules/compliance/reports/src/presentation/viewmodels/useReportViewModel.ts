"use client";

import { useState, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useModuleQueryScope } from "@core/cache";
import { complianceContainer } from "@modules/compliance/di";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { useI18n } from "@core/providers/i18n-provider";
import { downloadBlobFile } from "@core/common/file-download";
import { DownloadInterceptedError } from "@core/errors/download-intercepted";
import type {
  ComplianceReport,
  GenerateReportRequest,
} from "../../domain/entities/ComplianceReport";

function resolveReportFallbackFilename(report: ComplianceReport): string {
  if (report.downloadUrl) {
    const pathWithoutQuery = report.downloadUrl.split(/[?#]/)[0] ?? "";
    const lastSegment = pathWithoutQuery.split("/").filter(Boolean).pop();
    if (lastSegment && lastSegment.includes(".") && lastSegment !== "download") {
      return lastSegment;
    }
  }
  return `compliance-report-${report.id}.csv`;
}

/**
 * React hook/ViewModel orchestrating state and data flows for report view model.
 * Manages TanStack Query hooks, query cache keys, and repository fetch requests.
 */
export function useReportViewModel() {
  const { reportRepository } = complianceContainer;
  const queryClient = useQueryClient();
  const { tenantScope, isScopeReady } = useModuleQueryScope();
  const { success, error: showError } = useEnhancedToast();
  const { t } = useI18n();
  const [downloadingReportId, setDownloadingReportId] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ["compliance", "reports", tenantScope],
    queryFn: () => reportRepository.getAll({ page: 1, pageSize: 50 }),
    enabled: isScopeReady,
    staleTime: 10_000,
    retry: false,
    // Auto-poll every 5s while any report is still pending
    refetchInterval: (query) => {
      const items = query.state.data?.items ?? [];
      return items.some((r) => r.isPending) ? 5_000 : false;
    },
  });

  const generateMutation = useMutation({
    mutationFn: (data: GenerateReportRequest) => reportRepository.generate(data),
    onSuccess: () => {
      // Immediately refetch so the new Pending report appears and polling kicks in
      queryClient.invalidateQueries({ queryKey: ["compliance", "reports", tenantScope] });
      success({ title: t("compliance.reports.generating") });
    },
    onError: (err: Error) => {
      showError({ title: t("common.error"), description: err.message });
    },
  });

  const downloadReport = useCallback(
    async (report: ComplianceReport) => {
      setDownloadingReportId(report.id);
      try {
        const result = report.downloadUrl
          ? await reportRepository.downloadByUrl(report.downloadUrl)
          : await reportRepository.downloadWithMeta(report.id, "csv");
        const fallbackFilename = resolveReportFallbackFilename(report);
        downloadBlobFile(result.blob, result.filename ?? fallbackFilename);
        success({ title: t("common.success") });
      } catch (err) {
        if (err instanceof DownloadInterceptedError) {
          return;
        }
        const message = err instanceof Error ? err.message : t("common.error");
        showError({ title: t("common.error"), description: message });
      } finally {
        setDownloadingReportId((current) => (current === report.id ? null : current));
      }
    },
    [reportRepository, showError, success, t],
  );

  const reports = query.data?.items ?? [];
  const pendingCount = reports.filter((r) => r.isPending).length;

  return {
    reports,
    totalCount: query.data?.totalCount ?? 0,
    pendingCount,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
    generateReport: generateMutation.mutateAsync,
    isGenerating: generateMutation.isPending,
    downloadReport,
    downloadingReportId,
  };
}
