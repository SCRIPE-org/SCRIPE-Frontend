import { useMemo, useState } from "react";
import Link from "@core/routing/link";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Hourglass,
  Plus,
  RefreshCw,
  ShieldAlert,
  Users,
} from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { Alert, AlertDescription, AlertTitle } from "@core/ui/alert";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { StatGrid, type StatGridItem } from "@core/ui/stat-card";
import { AcademyWorkspaceGate } from "@modules/academy/shared";
import type { AcademyTrial } from "../../domain/entities/AcademyTrial";
import { useAcademyTrialsViewModel } from "../viewmodels/useAcademyTrialsViewModel";
import { useAcademyScope } from "@modules/academy/shared";
import { summarizeTrials } from "./trialSummary";
import { TrialScheduleDialog } from "./TrialScheduleDialog";
import { TrialDecisionDialog } from "./TrialDecisionDialog";
import { TrialAssessment } from "./TrialAssessment";
import { TrialProgress } from "./TrialProgress";
import { TrialSchedule } from "./TrialSchedule";
import { TrialQueue } from "./TrialQueue";
function getTodayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function AcademyTrialsView() {
  useModuleLocales(() => import("../../../locales"), "academyTrials");
  const scope = useAcademyScope();
  return <TrialWorkspace key={JSON.stringify(scope)} />;
}
function TrialWorkspace() {
  const { t, direction } = useI18n();
  const vm = useAcademyTrialsViewModel();
  const todayIso = getTodayIsoDate();
  const [selectedDate, setSelectedDate] = useState<string>(todayIso);
  const [selectedTrialId, setSelectedTrialId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("all");

  const [showScheduleModal, setShowScheduleModal] = useState(() => {
    if (typeof window === "undefined") return false;
    const params = new URLSearchParams(window.location.search);
    return (
      params.get("view") === "intake" ||
      params.get("intake") === "true" ||
      params.get("view") === "schedule"
    );
  });
  const [activeTrial, setActiveTrial] = useState<AcademyTrial | null>(null);
  const [scheduledDate, setScheduledDate] = useState(todayIso);

  const { trials } = vm;
  function openSchedule() {
    setScheduledDate(selectedDate);
    setShowScheduleModal(true);
  }
  const filteredTrials = useMemo(() => {
    return trials.filter((trial) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const haystack = [
          trial.athleteNameEn,
          trial.athleteNameAr,
          trial.offeringNameEn,
          trial.offeringNameAr,
          trial.sportCode,
          trial.id,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      if (selectedStatus !== "all" && trial.status !== selectedStatus) {
        return false;
      }
      return true;
    });
  }, [searchQuery, selectedStatus, trials]);

  const selectedTrial =
    filteredTrials.find((row) => row.id === selectedTrialId) ?? filteredTrials[0] ?? null;
  const summary = useMemo(() => summarizeTrials(trials), [trials]);
  const {
    pendingCount,
    scheduledCount,
    decisionPendingCount,
    decidedCount,
    acceptedCount,
    conversionRate,
  } = summary;
  const kpiItems: StatGridItem[] = useMemo(
    () => [
      {
        label: t("academyTrials.kpiPending"),
        value: pendingCount,
        icon: Users,
        subtitle:
          pendingCount > 0 ? t("academyTrials.inQueueBadge") : t("academyTrials.clearBadge"),
        featured: true,
      },
      {
        label: t("academyTrials.kpiScheduled"),
        value: scheduledCount,
        icon: Calendar,
        subtitle: t("academyTrials.scheduledDesc"),
      },
      {
        label: t("academyTrials.kpiDecisionPending"),
        value: decisionPendingCount,
        icon: Hourglass,
        subtitle:
          decisionPendingCount > 0
            ? t("academyTrials.actionRequiredBadge")
            : t("academyTrials.upToDateBadge"),
      },
      {
        label: t("academyTrials.kpiAcceptanceRate"),
        value: conversionRate,
        icon: CheckCircle2,
        subtitle: decidedCount > 0 ? `${acceptedCount}/${decidedCount}` : "0",
      },
    ],
    [
      acceptedCount,
      conversionRate,
      decidedCount,
      decisionPendingCount,
      pendingCount,
      scheduledCount,
      t,
    ],
  );
  return (
    <AcademyWorkspaceGate>
      <div className="min-h-screen bg-nx-ground text-nx-ink p-5 sm:p-7 space-y-5" dir={direction}>
        {!vm.canView ? (
          <Alert variant="destructive">
            <ShieldAlert className="h-4 w-4" aria-hidden="true" />
            <AlertTitle>{t("academyTrials.unauthorizedTitle")}</AlertTitle>
            <AlertDescription>{t("academyTrials.unauthorizedDesc")}</AlertDescription>
          </Alert>
        ) : (
          <>
            <div className="flex items-center gap-2 text-xs font-medium text-nx-ink-2">
              <Link
                href="/academy"
                className="hover:text-nx-ink transition-colors flex items-center gap-1"
              >
                <ArrowLeft className="h-3 w-3 rtl:rotate-180" aria-hidden="true" />
                <span>{t("academyTrials.breadcrumbOverview")}</span>
              </Link>
              <span>/</span>
              <span className="text-nx-ink font-semibold">{t("academyTrials.pageTitle")}</span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-nx-accent bg-nx-raised text-nx-accent shrink-0">
                  <ClipboardCheck className="h-6 w-6" aria-hidden="true" />
                </div>
                <div>
                  <h1 className="text-xl font-semibold tracking-tight text-nx-ink leading-tight">
                    {t("academyTrials.pageTitle")}
                  </h1>
                  <p className="text-xs text-nx-ink-2 mt-0.5">{t("academyTrials.pageSubtitle")}</p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => vm.exportCsv(filteredTrials)}
                  className="gap-1.5"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t("academyTrials.exportCsv")}</span>
                </Button>

                {vm.canCreate && (
                  <Button type="button" size="sm" onClick={openSchedule} className="gap-1.5">
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t("academyTrials.scheduleTrial")}</span>
                  </Button>
                )}
              </div>
            </div>

            <StatGrid items={kpiItems} columns={4} />

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-nx-raised border border-nx-line p-3 rounded-2xl">
              <div className="flex items-center gap-2.5 flex-1 flex-wrap">
                <div className="flex-1 min-w-[200px] max-w-sm">
                  <Input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t("academyTrials.searchPlaceholder")}
                    aria-label={t("academyTrials.searchPlaceholder")}
                  />
                </div>

                <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                  <SelectTrigger className="w-44" aria-label={t("academyTrials.allStatuses")}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t("academyTrials.allStatuses")}</SelectItem>
                    <SelectItem value="Requested">{t("academyTrials.statusRequested")}</SelectItem>
                    <SelectItem value="Scheduled">{t("academyTrials.statusScheduled")}</SelectItem>
                    <SelectItem value="Attended">{t("academyTrials.statusAttended")}</SelectItem>
                    <SelectItem value="Evaluated">{t("academyTrials.statusEvaluated")}</SelectItem>
                    <SelectItem value="Accepted">{t("academyTrials.statusAccepted")}</SelectItem>
                    <SelectItem value="Waitlisted">
                      {t("academyTrials.statusWaitlisted")}
                    </SelectItem>
                    <SelectItem value="Rejected">{t("academyTrials.statusRejected")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void vm.fetchTrials()}
                aria-label={t("academyTrials.refresh")}
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${vm.loading ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
              </Button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <TrialQueue
                vm={vm}
                selectedTrial={selectedTrial}
                setSelectedTrialId={setSelectedTrialId}
                filteredTrials={filteredTrials}
                openSchedule={openSchedule}
              />
              <div className="lg:col-span-4 flex flex-col gap-4">
                <TrialSchedule
                  vm={vm}
                  selectedTrial={selectedTrial}
                  setSelectedTrialId={setSelectedTrialId}
                  openSchedule={openSchedule}
                  todayIso={todayIso}
                  selectedDate={selectedDate}
                  setSelectedDate={setSelectedDate}
                />
                <TrialProgress summary={summary} />
              </div>
              <TrialAssessment
                vm={vm}
                selectedTrial={selectedTrial}
                openDecision={setActiveTrial}
              />
            </div>
          </>
        )}

        {vm.canView && vm.canCreate && (
          <TrialScheduleDialog
            vm={vm}
            showScheduleModal={showScheduleModal}
            setShowScheduleModal={setShowScheduleModal}
            scheduledDate={scheduledDate}
            setScheduledDate={setScheduledDate}
          />
        )}
        {vm.canView && vm.canDecide && activeTrial && (
          <TrialDecisionDialog
            key={activeTrial.id}
            vm={vm}
            activeTrial={activeTrial}
            close={() => setActiveTrial(null)}
          />
        )}
      </div>
    </AcademyWorkspaceGate>
  );
}
