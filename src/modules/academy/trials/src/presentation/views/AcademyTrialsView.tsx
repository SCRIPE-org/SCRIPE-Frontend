"use client";

import React, { useMemo, useState } from "react";
import Link from "@core/routing/link";
import {
  Activity,
  ArrowLeft,
  Award,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Download,
  Hourglass,
  Plus,
  RefreshCw,
  ShieldAlert,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { useConfirmedAction } from "@core/hooks/use-confirmed-action";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { Alert, AlertDescription, AlertTitle } from "@core/ui/alert";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Card } from "@core/ui/card";
import { ConfirmationDialog } from "@core/ui/confirmation-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@core/ui/dialog";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { LoadingRegion } from "@core/ui/loading-region";
import { TableSkeleton } from "@core/ui/skeleton-composites";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { StatGrid, type StatGridItem } from "@core/ui/stat-card";
import { Textarea } from "@core/ui/textarea";
import { computeExactAge, parseUtcCalendarDate } from "@core/utils/date";
import { GenericSelect, type GenericSelectOption } from "@core/crud";
import { AcademyWorkspaceGate, preferredName } from "@modules/academy/shared";
import type { AcademyTrial } from "../../domain/entities/AcademyTrial";
import { TrialRubricScorer } from "../components/TrialRubricScorer";
import { useAcademyTrialsViewModel } from "../viewmodels/useAcademyTrialsViewModel";

type TrialTab = "evaluation" | "history" | "profile";

function getTodayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function getAthleteInitials(firstNameEn?: string | null, firstNameAr?: string | null): string {
  const name = (firstNameEn || firstNameAr || "").trim();
  if (!name) return "TR";
  const parts = name.split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "TR";
}

function TrialStatusBadge({ status, t }: { status: string; t: (key: string) => string }) {
  switch (status) {
    case "Evaluated":
      return (
        <Badge variant="info" className="gap-1">
          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
          <span>{t("academyTrials.statusEvaluated")}</span>
        </Badge>
      );
    case "Scheduled":
      return (
        <Badge variant="info" className="gap-1">
          <Calendar className="h-3 w-3" aria-hidden="true" />
          <span>{t("academyTrials.statusScheduled")}</span>
        </Badge>
      );
    case "Requested":
      return (
        <Badge variant="outline" className="gap-1">
          <Clock className="h-3 w-3" aria-hidden="true" />
          <span>{t("academyTrials.statusRequested")}</span>
        </Badge>
      );
    case "Attended":
      return (
        <Badge variant="warning" className="gap-1">
          <Activity className="h-3 w-3" aria-hidden="true" />
          <span>{t("academyTrials.statusAttended")}</span>
        </Badge>
      );
    case "Accepted":
      return (
        <Badge variant="success" className="gap-1">
          <Award className="h-3 w-3" aria-hidden="true" />
          <span>{t("academyTrials.statusAccepted")}</span>
        </Badge>
      );
    case "Waitlisted":
      return (
        <Badge variant="warning" className="gap-1">
          <Hourglass className="h-3 w-3" aria-hidden="true" />
          <span>{t("academyTrials.statusWaitlisted")}</span>
        </Badge>
      );
    case "Rejected":
      return (
        <Badge variant="destructive" className="gap-1">
          <X className="h-3 w-3" aria-hidden="true" />
          <span>{t("academyTrials.statusRejected")}</span>
        </Badge>
      );
    case "Cancelled":
      return <Badge variant="secondary">{t("academyTrials.statusCancelled")}</Badge>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
}

export function AcademyTrialsView() {
  const { t, language, direction } = useI18n();
  useModuleLocales(() => import("../../../locales"), "academyTrials");
  const toast = useEnhancedToast();
  const vm = useAcademyTrialsViewModel();
  const decideConfirm = useConfirmedAction();

  const todayIso = useMemo(() => getTodayIsoDate(), []);
  const [selectedDate, setSelectedDate] = useState<string>(todayIso);
  const [selectedTrialId, setSelectedTrialId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TrialTab>("evaluation");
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
  const [showDecideModal, setShowDecideModal] = useState(false);
  const [activeTrial, setActiveTrial] = useState<AcademyTrial | null>(null);

  const [athleteId, setAthleteId] = useState("");
  const [offeringId, setOfferingId] = useState("");
  const [scheduledDate, setScheduledDate] = useState(todayIso);
  const [scheduledTime, setScheduledTime] = useState("16:00");

  const [decisionType, setDecisionType] = useState<"Approved" | "Waitlisted" | "Rejected">(
    "Approved",
  );
  const [adminNotes, setAdminNotes] = useState("");

  const athleteOptions: GenericSelectOption[] = useMemo(
    () =>
      vm.athletesList.map((a) => {
        const enName = `${a.firstNameEn} ${a.lastNameEn}`.trim();
        const arName = `${a.firstNameAr ?? ""} ${a.lastNameAr ?? ""}`.trim();
        return {
          value: a.id,
          label: preferredName(enName, arName, language) || a.id,
          description: a.primarySportCode ?? undefined,
        };
      }),
    [language, vm.athletesList],
  );

  const offeringOptions: GenericSelectOption[] = useMemo(
    () =>
      vm.offeringsList.map((o) => ({
        value: o.id,
        label: preferredName(o.nameEn, o.nameAr, language) || o.id,
      })),
    [language, vm.offeringsList],
  );

  const filteredTrials = useMemo(() => {
    return vm.trials.filter((trial) => {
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
  }, [searchQuery, selectedStatus, vm.trials]);

  const selectedTrial = useMemo(() => {
    if (selectedTrialId) {
      const found = filteredTrials.find((tr) => tr.id === selectedTrialId);
      if (found) return found;
    }
    return filteredTrials[0] ?? null;
  }, [filteredTrials, selectedTrialId]);

  const sessionsOnDate = useMemo(
    () => vm.trials.filter((tr) => tr.scheduledDate === selectedDate),
    [selectedDate, vm.trials],
  );

  const formattedSelectedDate = useMemo(() => {
    const parsed = parseUtcCalendarDate(selectedDate);
    if (!parsed) return selectedDate;
    return parsed.toLocaleDateString(language === "ar" ? "ar-EG" : "en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }, [language, selectedDate]);

  const shiftSelectedDate = (deltaDays: number) => {
    const parsed = parseUtcCalendarDate(selectedDate) ?? new Date();
    const next = new Date(
      Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate() + deltaDays),
    );
    setSelectedDate(next.toISOString().slice(0, 10));
  };

  const pendingCount = useMemo(
    () => vm.trials.filter((tr) => tr.status === "Requested").length,
    [vm.trials],
  );
  const scheduledCount = useMemo(
    () => vm.trials.filter((tr) => tr.status === "Scheduled").length,
    [vm.trials],
  );
  const decisionPendingCount = useMemo(
    () => vm.trials.filter((tr) => tr.status === "Attended" || tr.status === "Evaluated").length,
    [vm.trials],
  );
  const decidedCount = useMemo(
    () =>
      vm.trials.filter(
        (tr) => tr.status === "Accepted" || tr.status === "Rejected" || tr.status === "Waitlisted",
      ).length,
    [vm.trials],
  );
  const acceptedCount = useMemo(
    () => vm.trials.filter((tr) => tr.status === "Accepted").length,
    [vm.trials],
  );
  const conversionRate =
    decidedCount > 0 ? `${Math.round((acceptedCount / decidedCount) * 100)}%` : "0%";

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

  const totalTrialsCount = vm.trials.length;
  const completedTrialsCount = useMemo(
    () =>
      vm.trials.filter(
        (tr) => tr.status === "Evaluated" || tr.status === "Attended" || tr.status === "Accepted",
      ).length,
    [vm.trials],
  );
  const inProgressTrialsCount = useMemo(
    () => vm.trials.filter((tr) => tr.status === "Scheduled").length,
    [vm.trials],
  );
  const pendingTrialsCount = useMemo(
    () => vm.trials.filter((tr) => tr.status === "Requested").length,
    [vm.trials],
  );
  const progressPercent =
    totalTrialsCount > 0 ? Math.round((completedTrialsCount / totalTrialsCount) * 100) : 0;

  const circumference = 251.3;
  const completedDash =
    totalTrialsCount > 0 ? (completedTrialsCount / totalTrialsCount) * circumference : 0;
  const inProgressDash =
    totalTrialsCount > 0 ? (inProgressTrialsCount / totalTrialsCount) * circumference : 0;

  const handleScheduleSubmit = async () => {
    if (!athleteId || !offeringId || !scheduledDate) return;
    await vm.requestTrial({
      athleteId,
      offeringId,
      scheduledDate,
      scheduledTime,
    });
    setShowScheduleModal(false);
    setAthleteId("");
    setOfferingId("");
  };

  const handleDecideRequest = () => {
    if (!activeTrial) return;
    const targetTrial = activeTrial;
    const payload = {
      approved: decisionType === "Approved",
      waitlisted: decisionType === "Waitlisted",
      adminDecisionNotes: adminNotes.trim() || undefined,
    };
    decideConfirm.requestConfirmation(
      async () => {
        await vm.decideTrial(targetTrial.id, payload);
        setShowDecideModal(false);
        setActiveTrial(null);
        setAdminNotes("");
      },
      {
        title: t("academyTrials.decisionConfirmTitle"),
        description: t("academyTrials.decisionConfirmDesc"),
        variant: decisionType === "Rejected" ? "destructive" : "default",
        confirmButtonText: t("academyTrials.confirm"),
        onError: (err) => {
          toast.error(err instanceof Error ? err.message : t("academyTrials.decideError"));
        },
      },
    );
  };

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
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      setScheduledDate(selectedDate);
                      setShowScheduleModal(true);
                    }}
                    className="gap-1.5"
                  >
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
              {/* Column 1: Trial Athletes Queue */}
              <Card className="lg:col-span-3 border-nx-line bg-nx-raised p-4 flex flex-col justify-between min-h-[600px]">
                <div>
                  <div className="flex items-center justify-between pb-3 border-b border-nx-line">
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-nx-accent" aria-hidden="true" />
                      <h2 className="text-sm font-bold text-nx-ink">
                        {t("academyTrials.queueHeading")}
                      </h2>
                    </div>
                    <Badge variant="outline">{filteredTrials.length}</Badge>
                  </div>

                  {vm.loading ? (
                    <LoadingRegion
                      loading={true}
                      label={t("academyTrials.loadingQueue")}
                      className="py-4"
                    >
                      <div className="space-y-3">
                        <TableSkeleton rows={5} columns={2} />
                        <p className="text-center text-xs text-nx-ink-2">
                          {t("academyTrials.loadingQueue")}
                        </p>
                      </div>
                    </LoadingRegion>
                  ) : filteredTrials.length === 0 ? (
                    <div className="py-16 text-center text-nx-ink-2 space-y-3">
                      <Users className="h-8 w-8 text-nx-ink-3 mx-auto" aria-hidden="true" />
                      <p className="text-xs font-medium text-nx-ink">
                        {t("academyTrials.queueEmptyTitle")}
                      </p>
                      <p className="text-xs text-nx-ink-2 max-w-xs mx-auto">
                        {t("academyTrials.queueEmptyHint")}
                      </p>
                      {vm.canCreate && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setScheduledDate(selectedDate);
                            setShowScheduleModal(true);
                          }}
                        >
                          {t("academyTrials.scheduleTrial")}
                        </Button>
                      )}
                    </div>
                  ) : (
                    <div className="max-h-[520px] overflow-y-auto mt-2 space-y-1.5">
                      {filteredTrials.map((trial) => {
                        const isSelected = selectedTrial?.id === trial.id;
                        const athleteName =
                          preferredName(trial.athleteNameEn, trial.athleteNameAr, language) ||
                          t("academyTrials.athleteFallback");
                        const offeringName =
                          preferredName(trial.offeringNameEn, trial.offeringNameAr, language) ||
                          "—";
                        const initials = getAthleteInitials(
                          trial.athleteNameEn,
                          trial.athleteNameAr,
                        );

                        return (
                          <Button
                            key={trial.id}
                            type="button"
                            variant="outline"
                            onClick={() => setSelectedTrialId(trial.id)}
                            className={`w-full h-auto flex-col items-stretch text-start p-3 rounded-xl border transition-colors ${
                              isSelected
                                ? "border-nx-accent bg-nx-accent-wash"
                                : "border-nx-line bg-nx-surface hover:border-nx-line-hi"
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0 mb-1.5">
                              <div className="h-8 w-8 rounded-lg flex items-center justify-center text-xs font-bold border border-nx-line bg-nx-raised text-nx-accent shrink-0">
                                {initials}
                              </div>
                              <div className="min-w-0">
                                <h3 className="text-xs font-bold text-nx-ink truncate">
                                  <bdi>{athleteName}</bdi>
                                </h3>
                                <p
                                  dir="ltr"
                                  className="text-xs text-nx-ink-3 truncate font-mono tabular-nums"
                                >
                                  {[trial.scheduledDate, trial.scheduledTime, trial.sportCode]
                                    .filter(Boolean)
                                    .join(" · ") || "—"}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center justify-between text-xs mt-1 pt-1.5 border-t border-nx-line">
                              <span className="text-nx-ink-2 truncate max-w-[130px]">
                                <bdi>{offeringName}</bdi>
                              </span>
                              <TrialStatusBadge status={trial.status} t={t} />
                            </div>
                          </Button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-nx-line text-xs text-nx-ink-2 mt-2">
                  <span>
                    {t("academyTrials.showingCount", {
                      shown: filteredTrials.length,
                      total: vm.trials.length,
                    })}
                  </span>
                </div>
              </Card>

              {/* Column 2: Evaluation Schedule & Progress */}
              <div className="lg:col-span-4 flex flex-col gap-4">
                <Card className="border-nx-line bg-nx-raised p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between pb-3 border-b border-nx-line">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-nx-accent" aria-hidden="true" />
                        <h2 className="text-sm font-bold text-nx-ink">
                          {t("academyTrials.evalScheduleHeading")}
                        </h2>
                      </div>
                      {vm.canCreate && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setScheduledDate(selectedDate);
                            setShowScheduleModal(true);
                          }}
                        >
                          {t("academyTrials.scheduleSessionBtn")}
                        </Button>
                      )}
                    </div>

                    <div className="flex items-center justify-between my-3 px-3 py-1.5 rounded-lg bg-nx-surface border border-nx-line text-xs">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => shiftSelectedDate(-1)}
                        aria-label={t("academyTrials.previousDay")}
                      >
                        ‹
                      </Button>
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-nx-ink">{formattedSelectedDate}</span>
                        {selectedDate === todayIso && (
                          <Badge variant="outline">{t("academyTrials.todayBadge")}</Badge>
                        )}
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => shiftSelectedDate(1)}
                        aria-label={t("academyTrials.nextDay")}
                      >
                        ›
                      </Button>
                    </div>

                    {sessionsOnDate.length === 0 ? (
                      <div className="py-8 px-4 text-center space-y-2 rounded-xl bg-nx-surface border border-nx-line my-2">
                        <Calendar className="h-6 w-6 text-nx-ink-3 mx-auto" aria-hidden="true" />
                        <p className="text-xs text-nx-ink font-medium">
                          {t("academyTrials.noSessionsDate")}
                        </p>
                        <p className="text-xs text-nx-ink-2 max-w-xs mx-auto">
                          {t("academyTrials.noSessionsDateHint")}
                        </p>
                        {vm.canCreate && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setScheduledDate(selectedDate);
                              setShowScheduleModal(true);
                            }}
                          >
                            {t("academyTrials.scheduleOnDate")}
                          </Button>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-2 mt-2">
                        {sessionsOnDate.map((session) => {
                          const isSelected = selectedTrial?.id === session.id;
                          const offeringName =
                            preferredName(
                              session.offeringNameEn,
                              session.offeringNameAr,
                              language,
                            ) || "—";
                          const athleteName =
                            preferredName(session.athleteNameEn, session.athleteNameAr, language) ||
                            t("academyTrials.athleteFallback");
                          return (
                            <Button
                              key={session.id}
                              type="button"
                              variant="outline"
                              onClick={() => setSelectedTrialId(session.id)}
                              className={`w-full h-auto flex-col items-stretch text-start p-3 rounded-xl border transition-colors ${
                                isSelected
                                  ? "border-nx-accent bg-nx-accent-wash"
                                  : "border-nx-line bg-nx-surface hover:border-nx-line-hi"
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <Badge variant="outline" className="font-mono">
                                  {session.scheduledTime || "16:00"}
                                </Badge>
                                <TrialStatusBadge status={session.status} t={t} />
                              </div>
                              <div className="mt-2">
                                <h3 className="text-xs font-bold text-nx-ink truncate">
                                  <bdi>{offeringName}</bdi>
                                </h3>
                                <p className="text-xs text-nx-ink-2 mt-0.5 truncate">
                                  <bdi>{athleteName}</bdi>
                                </p>
                              </div>
                            </Button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <p className="pt-2 text-xs text-nx-ink-2 text-center border-t border-nx-line mt-2">
                    {t("academyTrials.scheduleSyncNote")}
                  </p>
                </Card>

                <Card className="border-nx-line bg-nx-raised p-4">
                  <div className="flex items-center justify-between pb-3 border-b border-nx-line">
                    <div className="flex items-center gap-2">
                      <Activity className="h-4 w-4 text-nx-accent" aria-hidden="true" />
                      <h2 className="text-sm font-bold text-nx-ink">
                        {t("academyTrials.evalProgressHeading")}
                      </h2>
                    </div>
                    <span className="text-xs text-nx-ink-2">
                      {t("academyTrials.totalTrialsLabel", { count: totalTrialsCount })}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-4 mt-3">
                    <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
                      <svg
                        className="w-full h-full transform -rotate-90"
                        viewBox="0 0 100 100"
                        aria-hidden="true"
                      >
                        <circle
                          cx="50"
                          cy="50"
                          r="40"
                          stroke="var(--nx-line)"
                          strokeWidth="12"
                          fill="none"
                        />
                        {inProgressDash > 0 && (
                          <circle
                            cx="50"
                            cy="50"
                            r="40"
                            stroke="var(--nx-warning)"
                            strokeWidth="12"
                            fill="none"
                            strokeDasharray={`${inProgressDash} ${circumference}`}
                            strokeDashoffset={`-${completedDash}`}
                          />
                        )}
                        {completedDash > 0 && (
                          <circle
                            cx="50"
                            cy="50"
                            r="40"
                            stroke="var(--nx-accent-fill)"
                            strokeWidth="12"
                            fill="none"
                            strokeDasharray={`${completedDash} ${circumference}`}
                            strokeDashoffset="0"
                          />
                        )}
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                        <span className="text-lg font-semibold tabular-nums text-nx-ink leading-none">
                          {progressPercent}%
                        </span>
                        <span className="text-xs text-nx-ink-2 mt-0.5">
                          {t("academyTrials.completedPctLabel")}
                        </span>
                      </div>
                    </div>

                    <div className="flex-1 space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-nx-ink-2">{t("academyTrials.legendCompleted")}</span>
                        <span className="font-semibold tabular-nums text-nx-ink">
                          {completedTrialsCount}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-nx-ink-2">{t("academyTrials.legendScheduled")}</span>
                        <span className="font-semibold tabular-nums text-nx-ink">
                          {inProgressTrialsCount}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-nx-ink-2">{t("academyTrials.legendPending")}</span>
                        <span className="font-semibold tabular-nums text-nx-ink">
                          {pendingTrialsCount}
                        </span>
                      </div>
                    </div>
                  </div>
                </Card>
              </div>

              {/* Column 3: Dynamic Live Rubric Scorer & Decision */}
              <Card className="lg:col-span-5 border-nx-line bg-nx-raised p-4 flex flex-col justify-between min-h-[600px]">
                {!selectedTrial ? (
                  <div className="my-auto text-center text-nx-ink-2 space-y-3 py-16">
                    <ClipboardCheck
                      className="h-10 w-10 text-nx-ink-3 mx-auto"
                      aria-hidden="true"
                    />
                    <h2 className="text-sm font-bold text-nx-ink">
                      {t("academyTrials.noTrialSelected")}
                    </h2>
                    <p className="text-xs max-w-xs mx-auto">{t("academyTrials.selectTrialHint")}</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-nx-line gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="h-11 w-11 rounded-xl flex items-center justify-center text-sm font-bold border border-nx-accent bg-nx-accent-wash text-nx-accent shrink-0">
                          {getAthleteInitials(
                            selectedTrial.athleteNameEn,
                            selectedTrial.athleteNameAr,
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h2 className="text-sm font-bold text-nx-ink truncate">
                              <bdi>
                                {preferredName(
                                  selectedTrial.athleteNameEn,
                                  selectedTrial.athleteNameAr,
                                  language,
                                ) || t("academyTrials.athleteFallback")}
                              </bdi>
                            </h2>
                            <TrialStatusBadge status={selectedTrial.status} t={t} />
                          </div>
                          <p className="text-xs text-nx-ink-2 truncate mt-0.5">
                            <bdi>
                              {preferredName(
                                selectedTrial.offeringNameEn,
                                selectedTrial.offeringNameAr,
                                language,
                              ) || "—"}
                            </bdi>{" "}
                            · {selectedTrial.scheduledDate}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {(selectedTrial.status === "Evaluated" ||
                          selectedTrial.status === "Attended") &&
                          vm.canDecide && (
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => {
                                setActiveTrial(selectedTrial);
                                setShowDecideModal(true);
                              }}
                              className="gap-1"
                            >
                              <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>{t("academyTrials.recordDecision")}</span>
                            </Button>
                          )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 border-b border-nx-line pb-2 text-xs font-semibold">
                      {(["evaluation", "history", "profile"] as const).map((tabKey) => {
                        const labelKey =
                          tabKey === "evaluation"
                            ? "academyTrials.tabEvaluation"
                            : tabKey === "history"
                              ? "academyTrials.tabHistory"
                              : "academyTrials.tabProfile";
                        return (
                          <Button
                            key={tabKey}
                            type="button"
                            size="sm"
                            variant={activeTab === tabKey ? "default" : "ghost"}
                            onClick={() => setActiveTab(tabKey)}
                          >
                            {t(labelKey)}
                          </Button>
                        );
                      })}
                    </div>

                    {activeTab === "evaluation" && (
                      <div className="space-y-4">
                        <TrialRubricScorer
                          trial={selectedTrial}
                          rubric={vm.activeRubric}
                          loadingRubric={vm.loadingRubric}
                          canEvaluate={vm.canReview}
                          onLoadRubric={vm.fetchActiveRubric}
                          onSubmitEvaluation={async (trialId, payload) => {
                            await vm.submitEvaluation(trialId, payload);
                          }}
                          canDecide={vm.canDecide}
                          onOpenDecision={() => {
                            setActiveTrial(selectedTrial);
                            setShowDecideModal(true);
                          }}
                        />

                        {selectedTrial.status === "Accepted" && (
                          <Button asChild className="w-full">
                            <Link href="/academy/enrollments">
                              {t("academyTrials.proceedToEnrollment")}
                            </Link>
                          </Button>
                        )}
                      </div>
                    )}

                    {activeTab === "history" && (
                      <div className="p-4 rounded-xl border border-nx-line bg-nx-surface text-xs space-y-3">
                        <div className="flex items-start gap-3">
                          <div className="size-2 rounded-full bg-nx-accent-fill mt-1.5" />
                          <div>
                            <p className="font-semibold text-nx-ink">
                              {selectedTrial.status === "Evaluated" ||
                              selectedTrial.status === "Accepted"
                                ? t("academyTrials.evalCompletedHistory")
                                : t("academyTrials.sessionScheduledHistory")}
                            </p>
                            <p className="text-xs text-nx-ink-2 mt-0.5">
                              {selectedTrial.scheduledDate} {selectedTrial.scheduledTime || ""}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-start gap-3">
                          <div className="size-2 rounded-full bg-nx-ink-3 mt-1.5" />
                          <div>
                            <p className="font-semibold text-nx-ink">
                              {t("academyTrials.trialIntakeRegistered")}
                            </p>
                            <p className="text-xs text-nx-ink-2 mt-0.5">
                              {selectedTrial.scheduledDate}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    {activeTab === "profile" && (
                      <div className="p-4 rounded-xl border border-nx-line bg-nx-surface text-xs space-y-2.5">
                        <div className="flex justify-between border-b border-nx-line pb-1.5">
                          <span className="text-nx-ink-2">{t("academyTrials.entityIdLabel")}</span>
                          <span className="font-mono text-nx-ink">{selectedTrial.id}</span>
                        </div>
                        <div className="flex justify-between border-b border-nx-line pb-1.5">
                          <span className="text-nx-ink-2">{t("academyTrials.athleteIdLabel")}</span>
                          <span className="font-mono text-nx-ink">{selectedTrial.athleteId}</span>
                        </div>
                        <div className="flex justify-between border-b border-nx-line pb-1.5">
                          <span className="text-nx-ink-2">
                            {t("academyTrials.dateOfBirthLabel")}
                          </span>
                          <span className="text-nx-ink">
                            {selectedTrial.athleteDateOfBirth || "—"}
                          </span>
                        </div>
                        <div className="flex justify-between border-b border-nx-line pb-1.5">
                          <span className="text-nx-ink-2">{t("academyTrials.ageLabel")}</span>
                          <span className="text-nx-ink font-semibold">
                            {(() => {
                              const age =
                                selectedTrial.athleteCalculatedAge ??
                                computeExactAge(selectedTrial.athleteDateOfBirth);
                              return age !== null
                                ? `${age} ${t("academyTrials.yearsSuffix")}`
                                : "—";
                            })()}
                          </span>
                        </div>
                        <div className="flex justify-between border-b border-nx-line pb-1.5">
                          <span className="text-nx-ink-2">{t("academyTrials.genderLabel")}</span>
                          <span className="text-nx-ink">{selectedTrial.athleteGender || "—"}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-nx-ink-2">
                            {t("academyTrials.scheduleDateLabel")}
                          </span>
                          <span className="text-nx-ink">
                            {selectedTrial.evaluatedAt
                              ? new Date(selectedTrial.evaluatedAt).toLocaleDateString(
                                  language === "ar" ? "ar-EG" : "en-US",
                                )
                              : selectedTrial.scheduledDate}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </Card>
            </div>
          </>
        )}

        {/* Schedule Trial Dialog */}
        <Dialog open={showScheduleModal} onOpenChange={setShowScheduleModal}>
          <DialogContent dir={direction} className="max-w-lg bg-nx-surface border-nx-line">
            <DialogHeader>
              <DialogTitle>{t("academyTrials.scheduleTrial")}</DialogTitle>
              <DialogDescription>{t("academyTrials.scheduleModalDesc")}</DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label>{t("academyTrials.athleteLabel")}</Label>
                <GenericSelect
                  options={athleteOptions}
                  value={athleteId}
                  aria-label={t("academyTrials.athleteLabel")}
                  onValueChange={setAthleteId}
                  placeholder={t("academyTrials.selectAthletePlaceholder")}
                  disabled={vm.loadingSelectors}
                />
              </div>

              <div className="space-y-1.5">
                <Label>{t("academyTrials.offeringLabel")}</Label>
                <GenericSelect
                  options={offeringOptions}
                  value={offeringId}
                  aria-label={t("academyTrials.offeringLabel")}
                  onValueChange={setOfferingId}
                  placeholder={t("academyTrials.selectOfferingPlaceholder")}
                  disabled={vm.loadingSelectors}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="trial-schedule-date">{t("academyTrials.sessionDateLabel")}</Label>
                  <Input
                    id="trial-schedule-date"
                    type="date"
                    value={scheduledDate}
                    onChange={(e) => setScheduledDate(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="trial-schedule-time">{t("academyTrials.startTimeLabel")}</Label>
                  <Input
                    id="trial-schedule-time"
                    type="time"
                    value={scheduledTime}
                    onChange={(e) => setScheduledTime(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowScheduleModal(false)}>
                {t("academyTrials.cancel")}
              </Button>
              <Button
                type="button"
                disabled={!athleteId || !offeringId || !scheduledDate || vm.loading}
                loading={vm.loading}
                onClick={() => void handleScheduleSubmit()}
              >
                {t("academyTrials.scheduleTrial")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Admission Decision Dialog */}
        <Dialog
          open={showDecideModal && Boolean(activeTrial)}
          onOpenChange={(open) => {
            if (!open) setShowDecideModal(false);
          }}
        >
          <DialogContent dir={direction} className="max-w-lg bg-nx-surface border-nx-line">
            <DialogHeader>
              <DialogTitle>{t("academyTrials.recordDecision")}</DialogTitle>
              <DialogDescription>
                {activeTrial
                  ? `${preferredName(activeTrial.athleteNameEn, activeTrial.athleteNameAr, language) || t("academyTrials.athleteFallback")} · ${preferredName(activeTrial.offeringNameEn, activeTrial.offeringNameAr, language) || ""}`
                  : ""}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label>{t("academyTrials.admissionDecisionLabel")}</Label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { key: "Approved", label: t("academyTrials.decisionApproved") },
                      { key: "Waitlisted", label: t("academyTrials.decisionWaitlisted") },
                      { key: "Rejected", label: t("academyTrials.decisionRejected") },
                    ] as const
                  ).map((option) => (
                    <Button
                      key={option.key}
                      type="button"
                      variant={decisionType === option.key ? "default" : "outline"}
                      onClick={() => setDecisionType(option.key)}
                    >
                      {option.label}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="trial-decision-notes">
                  {t("academyTrials.decisionNotesLabel")}
                </Label>
                <Textarea
                  id="trial-decision-notes"
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  rows={3}
                  placeholder={t("academyTrials.decisionNotesPlaceholder")}
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowDecideModal(false)}>
                {t("academyTrials.cancel")}
              </Button>
              <Button type="button" onClick={handleDecideRequest}>
                {t("academyTrials.confirmDecisionBtn")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <ConfirmationDialog
          open={decideConfirm.isOpen}
          onOpenChange={(open) => {
            if (!open) decideConfirm.cancel();
          }}
          title={decideConfirm.options.title ?? t("academyTrials.decisionConfirmTitle")}
          description={decideConfirm.options.description ?? t("academyTrials.decisionConfirmDesc")}
          confirmText={decideConfirm.options.confirmButtonText ?? t("academyTrials.confirm")}
          variant={decideConfirm.options.variant ?? "default"}
          isLoading={decideConfirm.isPending}
          preventAutoClose
          onConfirm={decideConfirm.execute}
          onCancel={decideConfirm.cancel}
        />
      </div>
    </AcademyWorkspaceGate>
  );
}
