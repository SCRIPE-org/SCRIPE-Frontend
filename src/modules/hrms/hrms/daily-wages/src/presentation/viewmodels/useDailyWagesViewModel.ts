import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useI18n } from "@core/providers/i18n-provider";
import { useCurrentTenantId } from "@core/providers/tenant-context-provider";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { hrmsContainer } from "@modules/hrms/di";
import { toLocalDateInputValue } from "../../../../shared/utils/hrmsDateFormat";
import {
  DAILY_WAGE_STATUS_MAP,
  MUSTER_STATE_MAP,
  resolveEnumCode,
} from "../../../../shared/utils/enumNormalize";

export interface DailyWageFormState {
  staffMemberId: string;
  projectId: string;
  constructionSiteId: string;
  workDate: string;
  payableUnits: string;
  overtimeUnits: string;
  dailyRateOverride: string;
  notes: string;
}

const createInitialForm = (): DailyWageFormState => ({
  staffMemberId: "",
  projectId: "",
  constructionSiteId: "",
  workDate: toLocalDateInputValue(),
  payableUnits: "1",
  overtimeUnits: "0",
  dailyRateOverride: "",
  notes: "",
});

export function useDailyWagesViewModel() {
  const { t } = useI18n();
  const tenantScope = useCurrentTenantId() ?? "platform";
  const toast = useEnhancedToast();
  const qc = useQueryClient();

  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("entries");
  const [form, setForm] = useState<DailyWageFormState>(createInitialForm);
  const [musterProjectId, setMusterProjectId] = useState("");
  const [musterSiteId, setMusterSiteId] = useState("");
  const [musterDate, setMusterDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [musterAutoSubmit, setMusterAutoSubmit] = useState(true);
  const [musterDraft, setMusterDraft] = useState<
    Record<string, { state: number; overtimeUnits: string; notes: string }>
  >({});

  const entriesQ = useQuery({
    queryKey: ["hrms-daily-wages", tenantScope],
    queryFn: () => hrmsContainer.contractingFinanceOpsRepository.listDailyWages(),
  });
  const summaryQ = useQuery({
    queryKey: ["hrms-daily-wages-summary", tenantScope],
    queryFn: () => hrmsContainer.contractingFinanceOpsRepository.getDailyWageSummary(),
  });
  const projectsQ = useQuery({
    queryKey: ["hrms-projects", tenantScope, "dw"],
    queryFn: () => hrmsContainer.projectsRepository.listProjects({ pageSize: 100 }),
  });
  const sitesQ = useQuery({
    queryKey: ["hrms-sites", tenantScope, "dw"],
    queryFn: () => hrmsContainer.projectsRepository.listSites(),
  });
  const musterCrewQ = useQuery({
    queryKey: ["hrms-daily-wages-muster", tenantScope, musterProjectId, musterSiteId, musterDate],
    queryFn: () =>
      hrmsContainer.contractingFinanceOpsRepository.getMusterCrew(
        musterProjectId,
        musterSiteId,
        musterDate,
      ),
    enabled: activeTab === "muster" && Boolean(musterProjectId && musterSiteId && musterDate),
  });

  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: ["hrms-daily-wages", tenantScope] });
    void qc.invalidateQueries({ queryKey: ["hrms-daily-wages-summary", tenantScope] });
    void qc.invalidateQueries({ queryKey: ["hrms-daily-wages-muster", tenantScope] });
  };

  const musterSubmitM = useMutation({
    mutationFn: () => {
      const crew = musterCrewQ.data ?? [];
      // Exclude already-locked rows and preserve each worker's suggestedState when untouched
      const rows = crew
        .filter((c) => {
          const existingSt =
            c.existingStatus !== null && c.existingStatus !== undefined
              ? resolveEnumCode(c.existingStatus, DAILY_WAGE_STATUS_MAP)
              : -1;
          return existingSt !== 2 && existingSt !== 4;
        })
        .map((c) => {
          const d = musterDraft[c.staffMemberId];
          const suggested = resolveEnumCode(c.suggestedState, MUSTER_STATE_MAP, 1);
          return {
            staffMemberId: c.staffMemberId,
            state: d?.state ?? suggested,
            overtimeUnits: Number(d?.overtimeUnits ?? c.existingOvertimeUnits ?? 0),
            notes: d?.notes || c.notes || undefined,
          };
        });
      return hrmsContainer.contractingFinanceOpsRepository.submitMuster({
        projectId: musterProjectId,
        constructionSiteId: musterSiteId,
        workDate: musterDate,
        autoSubmit: musterAutoSubmit,
        rows,
      });
    },
    onSuccess: (res) => {
      toast.success(
        t("dailyWages.muster.batchSaved", {
          batch: res.musterBatchRef,
          created: res.createdCount,
          updated: res.updatedCount,
          skipped: res.absentSkippedCount,
        }),
      );
      invalidate();
    },
    onError: (e: unknown) =>
      toast.error(e instanceof Error ? e.message : t("dailyWages.messages.error")),
  });

  const createM = useMutation({
    mutationFn: () =>
      hrmsContainer.contractingFinanceOpsRepository.createDailyWage({
        staffMemberId: form.staffMemberId,
        projectId: form.projectId || undefined,
        constructionSiteId: form.constructionSiteId || undefined,
        workDate: form.workDate,
        payableUnits: Number(form.payableUnits || 1),
        overtimeUnits: Number(form.overtimeUnits || 0),
        dailyRateOverride: form.dailyRateOverride ? Number(form.dailyRateOverride) : undefined,
        notes: form.notes || undefined,
      }),
    onSuccess: () => {
      toast.success(t("dailyWages.messages.created"));
      setOpen(false);
      setForm(createInitialForm());
      invalidate();
    },
    onError: (e: unknown) =>
      toast.error(e instanceof Error ? e.message : t("dailyWages.messages.error")),
  });

  const actionM = useMutation({
    mutationFn: async ({ id, action }: { id: string; action: "submit" | "approve" | "reject" }) => {
      if (action === "submit") {
        return hrmsContainer.contractingFinanceOpsRepository.submitDailyWage(id);
      }
      if (action === "approve") {
        return hrmsContainer.contractingFinanceOpsRepository.approveDailyWage(id);
      }
      return hrmsContainer.contractingFinanceOpsRepository.rejectDailyWage(
        id,
        t("dailyWages.messages.rejectedReasonDefault"),
      );
    },
    onSuccess: (_d, vars) => {
      const key =
        vars.action === "submit"
          ? "submitted"
          : vars.action === "approve"
            ? "approved"
            : "rejected";
      toast.success(t(`dailyWages.messages.${key}`));
      invalidate();
    },
    onError: (e: unknown) =>
      toast.error(e instanceof Error ? e.message : t("dailyWages.messages.error")),
  });

  const projects = projectsQ.data?.items ?? [];
  const sites = (sitesQ.data ?? []).filter((s) => !form.projectId || s.projectId === form.projectId);
  const musterSites = (sitesQ.data ?? []).filter(
    (s) => !musterProjectId || s.projectId === musterProjectId,
  );

  return {
    open,
    setOpen,
    activeTab,
    setActiveTab,
    form,
    setForm,
    entries: entriesQ.data ?? [],
    isLoadingEntries: entriesQ.isLoading,
    summary: summaryQ.data,
    projects,
    sites,
    musterProjectId,
    setMusterProjectId,
    musterSiteId,
    setMusterSiteId,
    musterDate,
    setMusterDate,
    musterAutoSubmit,
    setMusterAutoSubmit,
    musterSites,
    musterCrew: musterCrewQ.data ?? [],
    isLoadingMusterCrew: musterCrewQ.isLoading,
    musterDraft,
    setMusterDraft,
    submitMuster: () => musterSubmitM.mutate(),
    isSubmittingMuster: musterSubmitM.isPending,
    createEntry: () => createM.mutate(),
    isCreating: createM.isPending,
    runAction: (id: string, action: "submit" | "approve" | "reject") =>
      actionM.mutate({ id, action }),
  };
}
