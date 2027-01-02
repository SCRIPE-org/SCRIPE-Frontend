import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { downloadBlobFile } from "@core/common/file-download";
import { useI18n } from "@core/providers/i18n-provider";
import { useCurrentTenantId } from "@core/providers/tenant-context-provider";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { hrmsContainer } from "@modules/hrms/di";

export function usePayrollBankFilesViewModel(payrollRunId: string | undefined, open: boolean) {
  const { t } = useI18n();
  const tenantScope = useCurrentTenantId() ?? "platform";
  const toast = useEnhancedToast();
  const qc = useQueryClient();

  const [voidingBatchId, setVoidingBatchId] = useState<string | null>(null);
  const [voidReason, setVoidReason] = useState("");

  const previewQ = useQuery({
    queryKey: ["hrms-bank-preview", tenantScope, payrollRunId],
    queryFn: () => hrmsContainer.contractingFinanceOpsRepository.previewBankFile(payrollRunId!),
    enabled: open && Boolean(payrollRunId),
  });

  const batchesQ = useQuery({
    queryKey: ["hrms-bank-batches", tenantScope],
    queryFn: () => hrmsContainer.contractingFinanceOpsRepository.listBankBatches(),
    enabled: open,
  });

  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: ["hrms-bank-preview", tenantScope, payrollRunId] });
    void qc.invalidateQueries({ queryKey: ["hrms-bank-batches", tenantScope] });
  };

  // Backend BankPaymentFileFormat: 1 = GenericCsv, 2 = GenericXlsx
  const generateM = useMutation({
    mutationFn: (format: 1 | 2) =>
      hrmsContainer.contractingFinanceOpsRepository.generateBankBatch(payrollRunId!, format),
    onSuccess: () => {
      toast.success(t("hrms.payrollBankFiles.generatedSuccess"));
      invalidate();
    },
    onError: (e: unknown) =>
      toast.error(e instanceof Error ? e.message : t("hrms.payrollBankFiles.errorGeneric")),
  });

  const voidM = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      hrmsContainer.contractingFinanceOpsRepository.voidBankBatch(id, reason),
    onSuccess: () => {
      toast.success(t("hrms.payrollBankFiles.voidedSuccess"));
      setVoidingBatchId(null);
      setVoidReason("");
      invalidate();
    },
    onError: (e: unknown) =>
      toast.error(e instanceof Error ? e.message : t("hrms.payrollBankFiles.errorGeneric")),
  });

  const downloadBatch = async (id: string, batchNumber: string, format: "csv" | "xlsx") => {
    try {
      const blob = await hrmsContainer.contractingFinanceOpsRepository.downloadBankBatch(
        id,
        format,
      );
      downloadBlobFile(blob, `payroll-bank-payment-${batchNumber}.${format}`);
      toast.success(t("hrms.payrollBankFiles.downloadedSuccess"));
      invalidate();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("hrms.payrollBankFiles.errorGeneric"));
    }
  };

  const runBatches = (batchesQ.data ?? []).filter(
    (b) => !payrollRunId || String(b.payrollRunId) === payrollRunId,
  );

  return {
    preview: previewQ.data as Record<string, unknown> | undefined,
    isLoadingPreview: previewQ.isLoading,
    batches: runBatches,
    isLoadingBatches: batchesQ.isLoading,
    generateBatch: (format: 1 | 2) => generateM.mutate(format),
    isGenerating: generateM.isPending,
    downloadBatch,
    voidingBatchId,
    setVoidingBatchId,
    voidReason,
    setVoidReason,
    confirmVoid: () => {
      if (!voidingBatchId || !voidReason.trim()) return;
      voidM.mutate({ id: voidingBatchId, reason: voidReason.trim() });
    },
    isVoiding: voidM.isPending,
  };
}
