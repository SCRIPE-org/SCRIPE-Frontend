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
  const now = new Date();
  const [selectedRunId, setSelectedRunId] = useState("");
  const [tab, setTab] = useState("si");
  const [year, setYear] = useState(now.getFullYear());
  const [quarter, setQuarter] = useState(Math.floor(now.getMonth() / 3) + 1);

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
  const form2Q = useQuery({
    queryKey: ["hrms-stat-form2", tenantScope, year],
    queryFn: () => hrmsContainer.contractingFinanceOpsRepository.getNosiForm2(year),
    enabled: tab === "nosiForm2",
  });
  const etaQ = useQuery({
    queryKey: ["hrms-stat-eta", tenantScope, year, quarter],
    queryFn: () => hrmsContainer.contractingFinanceOpsRepository.getEtaQuarterly(year, quarter),
    enabled: tab === "etaQuarterly",
  });

  const exportReport = async (
    kind: "si" | "tax" | "nosiForm2" | "etaQuarterly",
    format: "csv" | "xlsx" | "pdf",
  ) => {
    try {
      let blob: Blob;
      let fileName: string;
      if (kind === "si") {
        if (!activeRunId) return;
        blob = await hrmsContainer.contractingFinanceOpsRepository.exportSocialInsurance(
          activeRunId,
          format,
        );
        fileName = `social-insurance-nosi.${format}`;
      } else if (kind === "tax") {
        if (!activeRunId) return;
        blob = await hrmsContainer.contractingFinanceOpsRepository.exportIncomeTax(
          activeRunId,
          format,
        );
        fileName = `income-tax-martyrs.${format}`;
      } else if (kind === "nosiForm2") {
        blob = await hrmsContainer.contractingFinanceOpsRepository.exportNosiForm2(year, format);
        fileName = `nosi-form2-working-sheet-${year}.${format}`;
      } else {
        blob = await hrmsContainer.contractingFinanceOpsRepository.exportEtaQuarterly(
          year,
          quarter,
          format,
        );
        fileName = `eta-form4-working-sheet-${year}-Q${quarter}.${format}`;
      }
      downloadBlobFile(blob, fileName);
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
    year,
    setYear,
    quarter,
    setQuarter,
    finalizedRuns,
    si: siQ.data as Record<string, unknown> | undefined,
    isLoadingSi: siQ.isLoading,
    tax: taxQ.data as Record<string, unknown> | undefined,
    isLoadingTax: taxQ.isLoading,
    form2: form2Q.data as Record<string, unknown> | undefined,
    isLoadingForm2: form2Q.isLoading,
    eta: etaQ.data as Record<string, unknown> | undefined,
    isLoadingEta: etaQ.isLoading,
    exportReport,
  };
}
