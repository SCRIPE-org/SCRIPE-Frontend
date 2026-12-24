import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { downloadBlobFile } from "@core/common/file-download";
import { useI18n } from "@core/providers/i18n-provider";
import { useCurrentTenantId } from "@core/providers/tenant-context-provider";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { hrmsContainer } from "@modules/hrms/di";

export function useStatutoryComplianceViewModel() {
  const { t } = useI18n();
  const tenantScope = useCurrentTenantId() ?? "platform";
  const toast = useEnhancedToast();
  const [selectedRunId, setSelectedRunId] = useState("");
  const [tab, setTab] = useState("si");

  const runsQ = useQuery({
    queryKey: ["hrms-payroll-runs-stat", tenantScope],
    queryFn: () => hrmsContainer.payrollRepository.getRuns(),
  });
  const finalizedRuns = (runsQ.data ?? []).filter((r) => r.isFinalized);
  const activeRunId = selectedRunId || finalizedRuns[0]?.id || "";

  const siQ = useQuery({
    queryKey: ["hrms-stat-si", tenantScope, activeRunId],
    queryFn: () =>
      hrmsContainer.contractingFinanceOpsRepository.getSocialInsuranceReport(activeRunId),
    enabled: Boolean(activeRunId),
  });
  const taxQ = useQuery({
    queryKey: ["hrms-stat-tax", tenantScope, activeRunId],
    queryFn: () => hrmsContainer.contractingFinanceOpsRepository.getIncomeTaxReport(activeRunId),
    enabled: Boolean(activeRunId),
  });

  const exportReport = async (kind: "si" | "tax", format: "csv" | "xlsx" | "pdf") => {
    if (!activeRunId) return;
    try {
      const blob =
        kind === "si"
          ? await hrmsContainer.contractingFinanceOpsRepository.exportSocialInsurance(
              activeRunId,
              format,
            )
          : await hrmsContainer.contractingFinanceOpsRepository.exportIncomeTax(
              activeRunId,
              format,
            );
      downloadBlobFile(
        blob,
        `${kind === "si" ? "social-insurance-nosi" : "income-tax-martyrs"}.${format}`,
      );
      toast.success(
        t("statutoryCompliance.messages.exported", { format: format.toUpperCase() }),
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("statutoryCompliance.messages.exportFailed"));
    }
  };

  return {
    selectedRunId,
    setSelectedRunId,
    activeRunId,
    tab,
    setTab,
    finalizedRuns,
    si: siQ.data as Record<string, unknown> | undefined,
    isLoadingSi: siQ.isLoading,
    tax: taxQ.data as Record<string, unknown> | undefined,
    isLoadingTax: taxQ.isLoading,
    exportReport,
  };
}
