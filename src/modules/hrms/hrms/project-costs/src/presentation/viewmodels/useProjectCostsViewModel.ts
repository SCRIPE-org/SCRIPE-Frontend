import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { downloadBlobFile } from "@core/common/file-download";
import { useI18n } from "@core/providers/i18n-provider";
import { useCurrentTenantId } from "@core/providers/tenant-context-provider";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { hrmsContainer } from "@modules/hrms/di";

export function useProjectCostsViewModel() {
  const { t } = useI18n();
  const tenantScope = useCurrentTenantId() ?? "platform";
  const toast = useEnhancedToast();
  const qc = useQueryClient();

  const [selectedRunId, setSelectedRunId] = useState("");
  const [selectedBatchId, setSelectedBatchId] = useState("");

  const runsQ = useQuery({
    queryKey: ["hrms-payroll-runs-for-costs", tenantScope],
    queryFn: () => hrmsContainer.payrollRepository.getRuns(),
  });
  const finalizedRuns = (runsQ.data ?? []).filter((r) => r.isFinalized);

  const batchesQ = useQuery({
    queryKey: ["hrms-cost-batches", tenantScope],
    queryFn: () => hrmsContainer.contractingFinanceOpsRepository.listCostBatches(),
  });
  const batches = batchesQ.data ?? [];
  const activeBatchId = selectedBatchId || batches[0]?.id || "";

  const detailQ = useQuery({
    queryKey: ["hrms-cost-batch-detail", tenantScope, activeBatchId],
    queryFn: () => hrmsContainer.contractingFinanceOpsRepository.getCostBatchDetail(activeBatchId),
    enabled: Boolean(activeBatchId),
  });

  const generateM = useMutation({
    mutationFn: () => hrmsContainer.contractingFinanceOpsRepository.generateCostBatch(selectedRunId),
    onSuccess: (d) => {
      toast.success(t("projectCosts.messages.generated"));
      setSelectedBatchId(d.batch.id);
      void qc.invalidateQueries({ queryKey: ["hrms-cost-batches", tenantScope] });
    },
    onError: (e: unknown) =>
      toast.error(e instanceof Error ? e.message : t("projectCosts.messages.error")),
  });

  const finalizeM = useMutation({
    mutationFn: (id: string) => hrmsContainer.contractingFinanceOpsRepository.finalizeCostBatch(id),
    onSuccess: () => {
      toast.success(t("projectCosts.messages.finalized"));
      void qc.invalidateQueries({ queryKey: ["hrms-cost-batches", tenantScope] });
      void qc.invalidateQueries({
        queryKey: ["hrms-cost-batch-detail", tenantScope, activeBatchId],
      });
    },
    onError: (e: unknown) =>
      toast.error(e instanceof Error ? e.message : t("projectCosts.messages.error")),
  });

  const exportCsv = async () => {
    if (!activeBatchId) return;
    try {
      const blob =
        await hrmsContainer.contractingFinanceOpsRepository.exportCostBatchCsv(activeBatchId);
      downloadBlobFile(
        blob,
        `project-labour-costs-${detailQ.data?.batch.runNumber ?? activeBatchId}.csv`,
      );
      toast.success(t("projectCosts.messages.exported"));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("projectCosts.messages.error"));
    }
  };

  return {
    selectedRunId,
    setSelectedRunId,
    activeBatchId,
    setSelectedBatchId,
    finalizedRuns,
    batches,
    detail: detailQ.data,
    batch: detailQ.data?.batch,
    isLoadingDetail: detailQ.isLoading,
    generateBatch: () => generateM.mutate(),
    isGenerating: generateM.isPending,
    finalizeBatch: (id: string) => finalizeM.mutate(id),
    exportCsv,
  };
}
