"use client";

import Link from "@core/routing/link";
import { useI18n } from "@core/providers/i18n-provider";
import { usePermission, usePermissions } from "@core/hooks/use-permission";
import {
  ACADEMY_PERMISSIONS,
  AcademyWorkspaceGate,
  formatSessionTime,
} from "@modules/academy/shared";
import { useAcademyOverviewViewModel } from "../viewmodels/useAcademyOverviewViewModel";
import { Alert, AlertDescription, AlertTitle } from "@core/ui/alert";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Card, CardContent } from "@core/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@core/ui/dropdown-menu";
import { LoadingRegion } from "@core/ui/loading-region";
import { KpiRowSkeleton, TableSkeleton } from "@core/ui/skeleton-composites";
import { PageHeader } from "@core/ui/page-header";
import { StatGrid } from "@core/ui/stat-card";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckSquare,
  ChevronDown,
  ClipboardCheck,
  CreditCard,
  Gauge,
  GraduationCap,
  Layers,
  ListOrdered,
  MapPin,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";

export function AcademyOverviewView() {
  const { t, language, direction } = useI18n();
  const canView = usePermission(ACADEMY_PERMISSIONS.ACADEMY_OVERVIEW_VIEW);
  const { has } = usePermissions();
  const {
    state,
    metrics = null,
    todaySessions = [],
    refreshing,
    refresh,
  } = useAcademyOverviewViewModel();

  if (!canView) {
    return (
      <AcademyWorkspaceGate routePattern="/academy">
        <div className="mx-auto my-12 max-w-xl p-6" dir={direction}>
          <Alert variant="destructive">
            <ShieldAlert className="size-4" aria-hidden="true" />
            <AlertTitle className="font-semibold text-nx-ink">
              {t("academyOverview.unauthorized.title")}
            </AlertTitle>
            <AlertDescription className="mt-2 text-xs text-nx-ink-2">
              {t("academyOverview.unauthorized.description")}
            </AlertDescription>
          </Alert>
        </div>
      </AcademyWorkspaceGate>
    );
  }

  if (state.stage === "loading") {
    return (
      <AcademyWorkspaceGate routePattern="/academy">
        <LoadingRegion loading={true} className="p-4 sm:p-6">
          <div className="space-y-6">
            <KpiRowSkeleton count={4} />
            <TableSkeleton rows={5} columns={4} />
          </div>
        </LoadingRegion>
      </AcademyWorkspaceGate>
    );
  }

  if (state.stage === "failed" && state.error) {
    return (
      <AcademyWorkspaceGate routePattern="/academy">
        <div className="mx-auto my-12 max-w-xl p-6" dir={direction}>
          <Alert variant="destructive">
            <AlertTriangle className="size-4" aria-hidden="true" />
            <AlertTitle className="font-semibold text-nx-ink">
              {t("academyOverview.errors.loadFailed")}
            </AlertTitle>
            <AlertDescription className="mt-2 text-xs text-nx-ink-2">
              <p className="mb-3">{state.error}</p>
              <Button
                size="sm"
                variant="outline"
                onClick={() => void refresh()}
                disabled={refreshing}
                className="gap-2 text-xs"
              >
                <RefreshCw className="size-3.5" aria-hidden="true" />
                {t("academyOverview.errors.retry")}
              </Button>
            </AlertDescription>
          </Alert>
        </div>
      </AcademyWorkspaceGate>
    );
  }

  const nearFullGroups =
    metrics?.groupCapacityUtilization.groups.filter((g) => g.fillRatePercent >= 90).length ?? 0;
  const totalGroupsCap = metrics?.groupCapacityUtilization.totalCapacity ?? 0;
  const totalGroupsEnrolled = metrics?.groupCapacityUtilization.totalActiveMembers ?? 0;
  const overallUtilization =
    totalGroupsCap > 0
      ? Math.min(100, Math.round((totalGroupsEnrolled / totalGroupsCap) * 100))
      : 0;
  const attendanceRate = metrics?.sessionMetrics?.attendanceRatePercent ?? null;
  const completedSessions = metrics?.sessionMetrics?.totalCompletedSessions ?? 0;
  const scheduledSessionsCount =
    metrics?.sessionMetrics?.totalScheduledSessions ?? todaySessions.length;
  const overdueItemsCount = metrics?.financialReceivables.totalOverdueCount ?? 0;
  const pendingReceivablesCount = metrics?.financialReceivables.totalPendingCount ?? 0;
  const primarySummary = metrics?.financialReceivables.summariesByCurrency[0];
  const rawReceivablesCurrency = primarySummary?.currencyCode?.trim().toUpperCase() ?? "";
  const receivablesCurrency =
    rawReceivablesCurrency && /^[A-Z]{3}$/.test(rawReceivablesCurrency)
      ? rawReceivablesCurrency
      : "";
  const receivablesAmountFormatted = primarySummary
    ? new Intl.NumberFormat(language === "ar" ? "ar-EG-u-nu-latn" : "en-US", {
        maximumFractionDigits: 0,
      }).format(primarySummary.totalOutstanding)
    : "—";

  const attentionItems = [
    {
      title: t("academyOverview.attention.missingAttendance"),
      count: t("academyOverview.attention.missingAttendanceCount", {
        count: scheduledSessionsCount,
      }),
      icon: Calendar,
      iconColor: "text-destructive bg-destructive/10 border-destructive/30",
      href: "/academy/attendance",
      permission: ACADEMY_PERMISSIONS.ACADEMY_ATTENDANCE_VIEW,
    },
    {
      title: t("academyOverview.attention.pendingTrials"),
      count: t("academyOverview.attention.pendingTrialsCount", {
        count: state.pendingTrialsCount,
      }),
      icon: ClipboardCheck,
      iconColor: "text-nx-warning-strong bg-warning/15 border-warning-strong/30",
      href: "/academy/trials",
      permission: ACADEMY_PERMISSIONS.ACADEMY_TRIALS_VIEW,
    },
    {
      title: t("academyOverview.attention.overdueFees"),
      count: t("academyOverview.attention.overdueFeesCount", {
        count: overdueItemsCount,
      }),
      icon: CreditCard,
      iconColor: "text-destructive bg-destructive/10 border-destructive/30",
      href: "/academy/fees-receivables",
      permission: ACADEMY_PERMISSIONS.ACADEMY_ENROLLMENTS_VIEW,
    },
    {
      title: t("academyOverview.attention.groupsNearCapacity"),
      count: t("academyOverview.attention.groupsNearCapacityCount", {
        count: nearFullGroups,
      }),
      icon: Users,
      iconColor: "text-nx-warning-strong bg-warning/15 border-warning-strong/30",
      href: "/academy/groups",
      permission: ACADEMY_PERMISSIONS.ACADEMY_GROUPS_VIEW,
    },
    {
      title: t("academyOverview.attention.activeOfferings"),
      count: t("academyOverview.attention.activeOfferingsCount", {
        count: state.activeOfferingsCount,
      }),
      icon: Layers,
      iconColor: "text-nx-accent bg-nx-accent-wash border-primary/20",
      href: "/academy/offerings",
      permission: ACADEMY_PERMISSIONS.ACADEMY_OFFERINGS_VIEW,
    },
  ].filter((item) => !item.permission || has(item.permission));

  const enrollmentBreakdown = [
    {
      label: t("academyOverview.enrollmentCapacity.activeAthletes"),
      value: state.activeEnrollmentsCount,
      icon: Users,
    },
    {
      label: t("academyOverview.enrollmentCapacity.trialEnrollments"),
      value: state.pendingTrialsCount,
      icon: ClipboardCheck,
    },
    {
      label: t("academyOverview.enrollmentCapacity.pendingPayment"),
      value: pendingReceivablesCount,
      icon: CreditCard,
    },
    {
      label: t("academyOverview.enrollmentCapacity.waitlist"),
      value: metrics?.trialFunnel.waitlisted ?? 0,
      icon: ListOrdered,
    },
    {
      label: t("academyOverview.enrollmentCapacity.groupsNearFull"),
      value: nearFullGroups,
      icon: Gauge,
    },
  ];

  const workflows = [
    {
      title: t("academyOverview.quickActions.setupProgram"),
      desc: t("academyOverview.quickActions.setupProgramDesc"),
      icon: Layers,
      href: "/academy/programs",
      permission: ACADEMY_PERMISSIONS.ACADEMY_PROGRAMS_VIEW,
    },
    {
      title: t("academyOverview.quickActions.intakeAthlete"),
      desc: t("academyOverview.quickActions.intakeAthleteDesc"),
      icon: Users,
      href: "/academy/athletes",
      permission: ACADEMY_PERMISSIONS.ACADEMY_ATHLETES_VIEW,
    },
    {
      title: t("academyOverview.quickActions.scheduleTrial"),
      desc: t("academyOverview.quickActions.scheduleTrialDesc"),
      icon: ClipboardCheck,
      href: "/academy/trials",
      permission: ACADEMY_PERMISSIONS.ACADEMY_TRIALS_VIEW,
    },
    {
      title: t("academyOverview.quickActions.manageEnrollments"),
      desc: t("academyOverview.quickActions.manageEnrollmentsDesc"),
      icon: CheckSquare,
      href: "/academy/enrollments",
      permission: ACADEMY_PERMISSIONS.ACADEMY_ENROLLMENTS_VIEW,
    },
    {
      title: t("academyOverview.quickActions.manageGroups"),
      desc: t("academyOverview.quickActions.manageGroupsDesc"),
      icon: Users,
      href: "/academy/groups",
      permission: ACADEMY_PERMISSIONS.ACADEMY_GROUPS_VIEW,
    },
    {
      title: t("academyOverview.quickActions.sportsSetup"),
      desc: t("academyOverview.quickActions.sportsSetupDesc"),
      icon: Activity,
      href: "/academy/setup/sports",
      permission: ACADEMY_PERMISSIONS.ACADEMY_PROGRAMS_VIEW,
    },
  ];

  const visibleWorkflows = workflows.filter((wf) => !wf.permission || has(wf.permission));

  return (
    <AcademyWorkspaceGate routePattern="/academy">
      <div className="w-full space-y-6 p-6 text-nx-ink" dir={direction}>
        <PageHeader
          title={t("academyOverview.title")}
          description={t("academyOverview.description")}
          icon={GraduationCap}
          actions={
            <>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="gap-2 text-xs font-semibold"
                  >
                    <ShieldCheck className="size-3.5 text-nx-accent" aria-hidden="true" />
                    <span>{t("academyOverview.status.activeBadge")}</span>
                    <ChevronDown className="size-3 text-nx-ink-2" aria-hidden="true" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  aria-label={t("academyOverview.quickActions.title")}
                  className="w-64"
                >
                  {visibleWorkflows.map((wf) => (
                    <DropdownMenuItem key={wf.href} asChild className="cursor-pointer">
                      <Link
                        href={wf.href}
                        className="flex w-full items-center justify-between text-xs font-semibold text-nx-ink"
                      >
                        <span>{wf.title}</span>
                        <ArrowRight
                          className="size-3.5 text-nx-ink-2 rtl:rotate-180"
                          aria-hidden="true"
                        />
                      </Link>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void refresh()}
                disabled={refreshing}
                className="gap-2 text-xs font-semibold"
              >
                <RefreshCw
                  className={`size-3.5 ${refreshing ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
                <span>{t("academyOverview.actions.refresh")}</span>
              </Button>
            </>
          }
        />

        <StatGrid
          columns={5}
          items={[
            {
              id: "programs",
              label: t("academyOverview.kpi.programs"),
              value: state.activeProgramsCount,
              subtitle: t("academyOverview.kpi.programsDelta"),
              icon: Layers,
              featured: true,
            },
            {
              id: "enrollments",
              label: t("academyOverview.kpi.enrollments"),
              value: state.activeEnrollmentsCount,
              subtitle: t("academyOverview.kpi.enrollmentsSubtitle"),
              icon: Users,
            },
            {
              id: "trials",
              label: t("academyOverview.kpi.trials"),
              value: state.pendingTrialsCount,
              subtitle: t("academyOverview.kpi.trialsDelta"),
              icon: ClipboardCheck,
            },
            {
              id: "attendance",
              label: t("academyOverview.kpi.attendanceRate"),
              value:
                attendanceRate !== null ? (
                  <span dir="ltr" className="inline-flex items-baseline gap-0.5 text-2xl">
                    <span>{attendanceRate.toFixed(1)}</span>
                    <span className="text-sm font-medium text-nx-ink-3">%</span>
                  </span>
                ) : (
                  "—"
                ),
              subtitle: t("academyOverview.kpi.attendanceRateDelta", {
                completed: completedSessions,
              }),
              icon: Activity,
            },
            {
              id: "receivables",
              label: t("academyOverview.kpi.receivables"),
              value: (
                <span dir="ltr" className="inline-flex items-baseline gap-1 text-2xl">
                  <span>{receivablesAmountFormatted}</span>
                  <span className="text-sm font-medium text-nx-ink-3">{receivablesCurrency}</span>
                </span>
              ),
              subtitle: t("academyOverview.kpi.receivablesDelta", {
                count: pendingReceivablesCount,
              }),
              icon: CreditCard,
            },
          ]}
        />

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="size-4 text-nx-warning-strong" aria-hidden="true" />
              <h2 className="text-sm font-bold tracking-tight text-nx-ink">
                {t("academyOverview.attention.title")}
              </h2>
              <Badge variant="accent">{attentionItems.length}</Badge>
            </div>
            <Link
              href="/academy/attendance"
              className="flex items-center gap-1 text-xs font-semibold text-nx-ink-2 transition-colors hover:text-nx-accent"
            >
              <span>{t("academyOverview.attention.viewAll")}</span>
              <ArrowRight className="size-3 rtl:rotate-180" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {attentionItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="group flex items-center justify-between rounded-nx-lg border border-nx-line bg-nx-surface p-3 transition-colors hover:border-nx-line-hi hover:bg-nx-raised"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div
                      className={`flex size-8 shrink-0 items-center justify-center rounded-nx-control border ${item.iconColor}`}
                    >
                      <Icon className="size-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-nx-ink transition-colors group-hover:text-nx-accent">
                        {item.title}
                      </p>
                      <p className="truncate text-xs text-nx-ink-2 tabular-nums">{item.count}</p>
                    </div>
                  </div>
                  <ArrowRight
                    className="size-3.5 shrink-0 text-nx-ink-3 opacity-60 transition-[transform,opacity] duration-nx-micro ease-nx-enter group-hover:translate-x-0.5 group-hover:opacity-100 rtl:rotate-180 rtl:group-hover:-translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Card className="flex min-h-[310px] flex-col justify-between border-nx-line bg-nx-surface p-4">
            <CardContent className="p-0">
              <div className="flex items-center justify-between border-b border-nx-line pb-2">
                <div className="flex items-center gap-2">
                  <Calendar className="size-4 text-nx-accent" aria-hidden="true" />
                  <h3 className="text-sm font-bold text-nx-ink">
                    {t("academyOverview.todaySchedule.title")}
                  </h3>
                </div>
                <Link
                  href="/academy/sessions"
                  className="flex items-center gap-1 text-xs font-semibold text-nx-accent hover:underline"
                >
                  <span>{t("academyOverview.todaySchedule.viewSchedule")}</span>
                  <ArrowRight className="size-3 rtl:rotate-180" aria-hidden="true" />
                </Link>
              </div>
              <p className="mb-3 mt-1.5 text-xs text-nx-ink-2">
                {t("academyOverview.todaySchedule.subtitle")}
              </p>

              {todaySessions.length === 0 ? (
                <div className="rounded-nx-md border border-dashed border-nx-line p-6 text-center text-xs text-nx-ink-3">
                  {t("academyOverview.todaySchedule.noSessions")}
                </div>
              ) : (
                <div className="w-full text-xs">
                  <div className="grid grid-cols-12 border-b border-nx-line pb-2 text-xs font-medium text-nx-ink-3">
                    <div className="col-span-3">{t("academyOverview.todaySchedule.time")}</div>
                    <div className="col-span-4">{t("academyOverview.todaySchedule.session")}</div>
                    <div className="col-span-2">{t("academyOverview.todaySchedule.group")}</div>
                    <div className="col-span-3">{t("academyOverview.todaySchedule.location")}</div>
                  </div>
                  <div className="divide-y divide-nx-line">
                    {todaySessions.slice(0, 5).map((session) => (
                      <Link
                        key={session.id}
                        href={`/academy/sessions/${encodeURIComponent(session.id)}`}
                        className="grid grid-cols-12 items-center py-2.5 transition-colors hover:bg-nx-raised"
                      >
                        <div className="col-span-3 font-mono text-xs font-semibold text-nx-ink tabular-nums">
                          {formatSessionTime(
                            session.data.startUtc,
                            session.data.timeZoneId || "UTC",
                            language === "ar" ? "ar" : "en",
                          )}
                        </div>
                        <div className="col-span-4 flex items-center gap-1.5 truncate text-xs font-bold text-nx-ink">
                          <span className="inline-block h-3.5 w-1 shrink-0 rounded-full bg-nx-accent-fill" />
                          <span className="truncate">
                            {session.offeringName(language === "ar" ? "ar" : "en")}
                          </span>
                        </div>
                        <div className="col-span-2 truncate text-xs text-nx-ink-2">
                          {session.groupName(language === "ar" ? "ar" : "en")}
                        </div>
                        <div className="col-span-3 flex items-center gap-1 truncate text-xs text-nx-ink-2">
                          <MapPin className="size-3 shrink-0 text-nx-ink-3" aria-hidden="true" />
                          <span className="truncate">
                            {session.locationName(language === "ar" ? "ar" : "en") ||
                              t("academyOverview.todaySchedule.tbdLocation")}
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="flex min-h-[310px] flex-col justify-between border-nx-line bg-nx-surface p-4">
            <CardContent className="flex h-full flex-col justify-between p-0">
              <div>
                <div className="flex items-center justify-between border-b border-nx-line pb-2">
                  <div className="flex items-center gap-2">
                    <Users className="size-4 text-nx-accent" aria-hidden="true" />
                    <h3 className="text-sm font-bold text-nx-ink">
                      {t("academyOverview.enrollmentCapacity.title")}
                    </h3>
                  </div>
                  <Link
                    href="/academy/enrollments"
                    className="flex items-center gap-1 text-xs font-semibold text-nx-accent hover:underline"
                  >
                    <span>{t("academyOverview.enrollmentCapacity.viewEnrollments")}</span>
                    <ArrowRight className="size-3 rtl:rotate-180" aria-hidden="true" />
                  </Link>
                </div>
                <p className="mb-3 mt-1.5 text-xs text-nx-ink-2">
                  {t("academyOverview.enrollmentCapacity.subtitle")}
                </p>

                <div className="space-y-2.5">
                  {enrollmentBreakdown.map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.label}
                        className="flex items-center justify-between py-1 text-xs"
                      >
                        <div className="flex items-center gap-2 text-nx-ink-2">
                          <Icon className="size-3.5 text-nx-ink-3" aria-hidden="true" />
                          <span>{item.label}</span>
                        </div>
                        <span className="font-mono font-bold text-nx-ink tabular-nums">
                          {item.value}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-nx-line pt-3">
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="text-nx-ink-2">
                    {t("academyOverview.kpi.totalCapacityReached")}
                  </span>
                  <span className="font-mono font-bold text-nx-accent tabular-nums">
                    {overallUtilization}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full border border-nx-line bg-nx-raised">
                  <div
                    className="h-full rounded-full bg-nx-accent-fill transition-[width] duration-nx-panel ease-nx-enter"
                    style={{ width: `${overallUtilization}%` }}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="flex min-h-[310px] flex-col justify-between border-nx-line bg-nx-surface p-4">
            <CardContent className="p-0">
              <div className="flex items-center justify-between border-b border-nx-line pb-2">
                <div className="flex items-center gap-2">
                  <Layers className="size-4 text-nx-accent" aria-hidden="true" />
                  <h3 className="text-sm font-bold text-nx-ink">
                    {t("academyOverview.quickActions.title")}
                  </h3>
                </div>
              </div>
              <p className="mb-3 mt-1.5 text-xs text-nx-ink-2">
                {t("academyOverview.quickActions.subtitle")}
              </p>

              <div className="grid grid-cols-1 gap-2">
                {visibleWorkflows.slice(0, 4).map((qa) => {
                  const Icon = qa.icon;
                  return (
                    <Link
                      key={qa.href}
                      href={qa.href}
                      className="group flex items-center justify-between rounded-nx-control border border-nx-line bg-nx-surface p-2.5 transition-colors hover:border-nx-line-hi hover:bg-nx-raised"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div className="flex size-7 shrink-0 items-center justify-center rounded-nx-sm border border-nx-line bg-nx-raised text-nx-accent">
                          <Icon className="size-3.5" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-nx-ink transition-colors group-hover:text-nx-accent">
                            {qa.title}
                          </p>
                          <p className="truncate text-xs text-nx-ink-2">{qa.desc}</p>
                        </div>
                      </div>
                      <ArrowRight
                        className="size-3 shrink-0 text-nx-ink-3 opacity-50 transition-[transform,opacity] duration-nx-micro ease-nx-enter group-hover:translate-x-0.5 group-hover:opacity-100 rtl:rotate-180 rtl:group-hover:-translate-x-0.5"
                        aria-hidden="true"
                      />
                    </Link>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AcademyWorkspaceGate>
  );
}
