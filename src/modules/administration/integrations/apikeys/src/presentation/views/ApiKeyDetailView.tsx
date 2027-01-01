"use client";

import { useMemo, useRef, useState } from "react";
import {
  Activity,
  ChartNoAxesCombined,
  CheckCircle2,
  History,
  Info,
  KeyRound,
  Layers,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Timer,
  TrendingDown,
  TrendingUp,
  TriangleAlert,
  WifiOff,
} from "lucide-react";
import { resolveIntlLocale } from "@core/common/utils";
import { useBreadcrumbOverride } from "@core/hooks/use-breadcrumb-override";
import { useI18n } from "@core/providers/i18n-provider";
import { useParams, useRouter } from "@core/routing/navigation";
import { Alert, AlertDescription, AlertTitle } from "@core/ui/alert";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@core/ui/card";
import { ScripeAreaChart } from "@core/ui/chart";
import { AuditTimelineList, type AuditTimelineListItem } from "@core/ui/lifecycle-timeline";
import { LoadingRegion } from "@core/ui/loading-region";
import { SectionState } from "@core/ui/section-state";
import { SecurityPostureCard } from "@core/ui/security-posture-card";
import { Skeleton } from "@core/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@core/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@core/ui/toggle-group";
import { formatApiKeyDisplayPrefix } from "../../domain/entities/ApiKeyMetadata";
import { computeApiKeySecurityPosture } from "../../domain/entities/ApiKeySecurityPosture";
import {
  formatCompactCount,
  formatLocalizedChartDate,
  formatLocalizedChartTooltipDate,
  formatRelativeAge,
  mapPostureToCardProps,
  resolveApiKeyEnvironmentBadgeVariant,
} from "../apiKeyVisualMeta";
import { ApiKeyActivityLog } from "../components/ApiKeyActivityLog";
import { ApiKeyChartSection } from "../components/ApiKeyChartSection";
import { ApiKeyDangerZone } from "../components/ApiKeyDangerZone";
import { ApiKeyHeroBand } from "../components/ApiKeyHeroBand";
import { ApiKeyQuickStart } from "../components/ApiKeyQuickStart";
import { ApiKeyUnlockedEndpointsPanel } from "../components/ApiKeyUnlockedEndpointsPanel";
import { ApiKeyRecentActivityCard } from "../components/ApiKeyRecentActivityCard";
import { ApiKeyScopeHistory } from "../components/ApiKeyScopeHistory";
import { ApiKeyScopesPanel, type ScopeDraft } from "../components/ApiKeyScopesPanel";
import { ApiKeySettingsPanel, type SettingsDraft } from "../components/ApiKeySettingsPanel";
import { ApiKeySetupGuideLink } from "../components/ApiKeySetupGuideLink";
import { ApiKeyStatsCards } from "../components/ApiKeyStatsCards";
import { RevokeApiKeyDialog } from "../components/RevokeApiKeyDialog";
import { RotateKeyDialog } from "../components/RotateKeyDialog";
import { apiKeyUsageSummary } from "../viewmodels/apiKeyUsageSummary";
import { useApiKeyDetailViewModel } from "../viewmodels/useApiKeyDetailViewModel";
import { useApiKeyInsights, type ApiKeyInsightsDays } from "../viewmodels/useApiKeyInsights";
import { useApiKeyUnlockedEndpoints } from "../viewmodels/useApiKeyUnlockedEndpoints";
import { useIsApiKeyFieldRestricted } from "../viewmodels/useApiKeyRestrictedFields";

type DetailModel = ReturnType<typeof useApiKeyDetailViewModel>;

const INSIGHTS_WINDOWS: readonly ApiKeyInsightsDays[] = [7, 30, 90];

function RetryNotice({ message, retry }: { message: string; retry: () => void }) {
  const { t } = useI18n();
  return (
    <Alert variant="warning" className="flex flex-wrap items-center justify-between gap-3">
      <AlertDescription>{message}</AlertDescription>
      <Button type="button" variant="outline" size="sm" onClick={retry}>
        {t("apikeys.error.retry")}
      </Button>
    </Alert>
  );
}

export default function ApiKeyDetailView() {
  const id = useParams()?.id;
  const { t } = useI18n();
  useBreadcrumbOverride(t("apikeys.detailTitle"));
  // Integrations emits one unpadded base64url segment. The server resolves ownership.
  if (typeof id !== "string" || !id || /[^A-Za-z0-9_-]/.test(id)) return <DetailReadError />;
  return <ApiKeyRecord key={id} id={id} />;
}

function ApiKeyRecord({ id }: { id: string }) {
  const vm = useApiKeyDetailViewModel(id);
  if (!vm.isScopeReady || vm.isDetailLoading) {
    return (
      <LoadingRegion loading className="flex-1 space-y-5">
        <Skeleton className="h-10 w-1/3" />
        <Skeleton className="h-24" />
        <div className="grid gap-5 xl:grid-cols-2">
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
        </div>
      </LoadingRegion>
    );
  }
  const status = vm.detailError && "status" in vm.detailError ? vm.detailError.status : undefined;
  const retainEdits = status === 503 && vm.canUpdate && vm.lifecycleStatus === "active";
  const failure = vm.detailError || !vm.detail ? <DetailReadError vm={vm} status={status} /> : null;
  if (!vm.detail || (vm.detailError && !retainEdits)) return failure;
  return (
    <EditorSession
      key={JSON.stringify([vm.recordKey, vm.lifecycleStatus, vm.canUpdate])}
      failure={failure}
      vm={vm}
      detail={vm.detail}
      id={id}
    />
  );
}

function DetailReadError({ vm, status }: { vm?: DetailModel; status?: unknown }) {
  const router = useRouter();
  const { t } = useI18n();
  const missing = !vm || status === 404;
  const denied = status === 401 || status === 403;
  const waiting = !missing && !denied && vm.detailPaused;
  return (
    <div className="mx-auto flex max-w-lg flex-1 flex-col items-center justify-center gap-4 py-8 text-center">
      {waiting && <WifiOff className="size-6 text-nx-ink-2" aria-hidden="true" />}
      <h1 className="font-semibold text-nx-ink" aria-live={waiting ? "polite" : "assertive"}>
        {waiting
          ? t("apikeys.error.waitingForConnection")
          : denied
            ? t("apikeys.error.denied")
            : missing
              ? t("apikeys.error.notFound")
              : vm.detail
                ? t("apikeys.error.refresh")
                : t("apikeys.error.load")}
      </h1>
      <div className="flex flex-wrap gap-3">
        <Button variant="outline" onClick={() => router.push("/integrations/apikeys")}>
          {t("apikeys.backToList")}
        </Button>
        {!waiting && !missing && !denied && (
          <Button onClick={() => vm.retryDetail()}>{t("apikeys.error.retry")}</Button>
        )}
      </div>
    </div>
  );
}

type LoadedDetail = { vm: DetailModel; detail: NonNullable<DetailModel["detail"]>; id: string };

// A temporary read failure may preserve edits, never the old DOM or a confirmation.
function EditorSession({ vm, detail, failure, id }: LoadedDetail & { failure: React.ReactNode }) {
  const settings = useState<SettingsDraft | null>(null);
  const scopes = useState<ScopeDraft | null>(null);
  if (failure) return failure;
  return <KeyDetail vm={vm} detail={detail} id={id} settings={settings} scopes={scopes} />;
}

function resolveAuditIcon(action: string) {
  const lower = action.toLowerCase();
  if (lower.includes("rotate")) return { icon: RotateCcw, dotTone: "warning" as const };
  if (lower.includes("create")) return { icon: KeyRound, dotTone: "success" as const };
  if (lower.includes("revoke") || lower.includes("delete"))
    return { icon: ShieldCheck, dotTone: "danger" as const };
  return { icon: History, dotTone: "accent" as const };
}

function KeyDetail({
  vm,
  detail,
  id,
  settings,
  scopes,
}: LoadedDetail & {
  settings: React.ComponentProps<typeof ApiKeySettingsPanel>["draftState"];
  scopes: React.ComponentProps<typeof ApiKeyScopesPanel>["draftState"];
}) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const router = useRouter();
  const { t, language = "en", direction } = useI18n();
  const [insightsDays, setInsightsDays] = useState<ApiKeyInsightsDays>(30);
  const [activeTab, setActiveTab] = useState<"overview" | "requests" | "access">("overview");
  const [renderedAtMs] = useState(() => Date.now());

  const insightsVm = useApiKeyInsights(id, insightsDays, !vm.detailError && !vm.detailPaused);
  const endpointsVm = useApiKeyUnlockedEndpoints(
    id,
    vm.lifecycleStatus === "active" && !vm.verifyingDetail && !vm.detailError && !vm.detailPaused,
  );

  // A refresh can replace an active credential without changing the record ID.
  // Retire only the confirmation on a new snapshot, leaving both editors intact.
  const [revokeFor, setRevokeFor] = useState<typeof detail | null>(null);
  if (revokeFor && revokeFor !== detail) setRevokeFor(null);
  const trigger = useRef<HTMLElement | null>(null);
  const { canUpdate, canDelete } = vm;
  const active = vm.lifecycleStatus === "active";
  const restricted = useIsApiKeyFieldRestricted();
  // The chart derives rates from grouped counts. The log also filters by its row fields.
  const showChart = ![
    "period",
    "totalHits",
    "successHits",
    "failureHits",
    "avgResponseTimeMs",
  ].some(restricted);
  const showActivity =
    !restricted("items") &&
    !restricted("totalCount") &&
    !["id", "endpoint", "method", "statusCode", "responseTimeMs", "ipAddress", "requestedAt"].some(
      (field) => restricted(field) || restricted("items." + field),
    );
  const unused =
    active &&
    !vm.verifyingDetail &&
    !vm.statsFailed &&
    !vm.isStatsLoading &&
    vm.statsSettled &&
    vm.stats != null &&
    apiKeyUsageSummary(vm.stats, restricted).state === "unused";
  const recovery = vm.writeNotice ? t(vm.writeNotice.recovery) : undefined;

  const createdMs = detail.createdAt ? Date.parse(detail.createdAt) : Number.NaN;
  const ageDays = Number.isFinite(createdMs)
    ? Math.max(0, (renderedAtMs - createdMs) / 86_400_000)
    : 0;
  const posture = useMemo(() => {
    if (insightsVm.insights?.securityPosture) return insightsVm.insights.securityPosture;
    return computeApiKeySecurityPosture({
      isCurrentlyActive: vm.lifecycleStatus === "active",
      expiresAt: detail.expiresAt ?? null,
      ipWhitelist: detail.ipWhitelist ?? null,
      scopes: detail.scopesList ?? [],
      rateLimitPerMinute: detail.rateLimitPerMinute ?? null,
      monthlyQuota: detail.monthlyQuota ?? null,
      allowedOrigins: detail.allowedOrigins ?? null,
      ageDays,
      useCase: detail.useCase ?? null,
      isFieldRestricted: restricted,
      nowMs: renderedAtMs,
    });
  }, [
    ageDays,
    detail.allowedOrigins,
    detail.expiresAt,
    detail.ipWhitelist,
    detail.monthlyQuota,
    detail.rateLimitPerMinute,
    detail.scopesList,
    detail.useCase,
    insightsVm.insights?.securityPosture,
    renderedAtMs,
    restricted,
    vm.lifecycleStatus,
  ]);

  const postureCardProps = useMemo(
    () =>
      mapPostureToCardProps(posture, t, {
        onRecommendationAction:
          canUpdate && active ? () => router.push(`/integrations/apikeys/${id}/edit`) : undefined,
      }),
    [active, canUpdate, id, posture, router, t],
  );

  const insights = insightsVm.insights;
  const number = new Intl.NumberFormat(resolveIntlLocale(language));
  const environment = detail.environment ?? "Production";
  const showOverview = !vm.detailPaused && Boolean(detail.id);
  const showInsightsWidgets =
    !vm.detailPaused && !insightsVm.isUnavailable && !insightsVm.isDenied && insights !== null;

  const volumeData = (insights?.dailyVolume ?? []).map((point) => ({
    date: point.date,
    requests: point.requests,
  }));
  const volumePeakPoint = volumeData.reduce<{ date: string; requests: number } | null>(
    (best, point) =>
      point.requests > 0 && (!best || point.requests > best.requests) ? point : best,
    null,
  );

  const auditItems: AuditTimelineListItem[] = (insights?.auditTimeline ?? []).map((event) => {
    const style = resolveAuditIcon(event.action);
    const relative = formatRelativeAge(event.occurredAtUtc, language);
    const normalizedAction = event.action
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_");
    const actionKey = `apikeys.flagship.posture.auditActions.${normalizedAction}`;
    const localizedAction = t(actionKey);
    const badgeLabel =
      localizedAction && localizedAction !== actionKey ? localizedAction : event.action;
    return {
      id: event.encryptedEventId,
      badgeLabel,
      badgeTone:
        style.dotTone === "danger"
          ? "danger"
          : style.dotTone === "warning"
            ? "warning"
            : style.dotTone === "success"
              ? "success"
              : "accent",
      icon: style.icon,
      dotTone: style.dotTone,
      reason: event.summary,
      actor: event.actorDisplayName,
      timestampLabel: relative ?? event.occurredAtUtc,
      metaChips: event.changedFieldNames,
    };
  });

  function requestRevoke() {
    if (!vm.canRevoke || !active || vm.isBusy) return;
    trigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setRevokeFor(detail);
  }

  const currentTab = !showActivity && activeTab === "requests" ? "overview" : activeTab;

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-4 bg-nx-ground pb-4">
      <ApiKeyHeroBand
        detail={detail}
        isRotating={vm.isRotating}
        verifying={vm.verifyingDetail}
        isRevoking={vm.isRevoking}
        busy={vm.isBusy}
        onRotate={vm.rotate}
        onRevoke={requestRevoke}
        onEdit={() => router.push(`/integrations/apikeys/${id}/edit`)}
        canRotate={canUpdate}
        canEdit={canUpdate}
        rotationUnconfirmed={vm.rotationUnconfirmed || vm.rotationReceiptLost}
        headingRef={headingRef}
        canRevoke={vm.canRevoke}
        ownerDisplayName={insights?.owner?.displayName}
        ownerInitials={insights?.owner?.initials}
      />
      {vm.detailPaused ? (
        <Alert variant="warning">
          <WifiOff aria-hidden="true" />
          <AlertDescription>{t("apikeys.error.cachedDetails")}</AlertDescription>
        </Alert>
      ) : (
        vm.lifecycleStatus === "unknown" &&
        !vm.verifyingDetail && (
          <RetryNotice message={t("apikeys.error.lifecycle")} retry={() => vm.retryDetail()} />
        )
      )}
      {(vm.writeNotice?.kind === "revoke" || vm.writeNotice?.kind === "delete") && (
        <Alert variant="warning">
          <AlertDescription>{recovery}</AlertDescription>
        </Alert>
      )}
      {canUpdate && active && (vm.rotationUnconfirmed || vm.rotationReceiptLost) && (
        <Alert variant="warning">
          <AlertTitle>
            {vm.rotationReceiptLost
              ? t("apikeys.rotate.receiptLostTitle")
              : t("apikeys.rotate.uncertainTitle")}
          </AlertTitle>
          <AlertDescription>
            {vm.rotationReceiptLost
              ? t("apikeys.rotate.receiptLost")
              : t("apikeys.rotate.unconfirmed")}
          </AlertDescription>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-3"
            onClick={() => {
              vm.acknowledgeRotation();
              headingRef.current?.focus();
            }}
          >
            {t("apikeys.rotate.checked")}
          </Button>
        </Alert>
      )}

      {/* Executive Top Tabs: Overview (1-viewport executive summary) | Request log | Access & limits */}
      <Tabs
        value={currentTab}
        onValueChange={(next) => setActiveTab(next as "overview" | "requests" | "access")}
        className="min-w-0 space-y-4"
      >
        <TabsList className="w-fit">
          <TabsTrigger value="overview">{t("apikeys.flagship.detail.tabOverview")}</TabsTrigger>
          {showActivity && (
            <TabsTrigger value="requests">{t("apikeys.flagship.detail.tabRequestLog")}</TabsTrigger>
          )}
          <TabsTrigger value="access">{t("apikeys.flagship.detail.tabAccessLimits")}</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-0 space-y-4 focus-visible:outline-none">
          {!(showInsightsWidgets && !restricted("totalHits")) &&
            (vm.statsFailed ? (
              <RetryNotice message={t("apikeys.error.stats")} retry={() => vm.retryStats()} />
            ) : (
              vm.stats && <ApiKeyStatsCards stats={vm.stats} isLoading={vm.isStatsLoading} />
            ))}

          {/* Executive 2-Column Body: Main Telemetry & Controls (8) | Sticky Unified Security Posture Rail (4) */}
          <div className="grid min-w-0 items-start gap-4 xl:grid-cols-12">
            <div className="grid min-w-0 gap-4 empty:hidden xl:col-span-8">
              {/* Row 1: Overview | Scopes */}
              <div
                className={
                  showOverview && !restricted("scopes")
                    ? "grid min-w-0 items-stretch gap-4 lg:grid-cols-2"
                    : "grid min-w-0 gap-4"
                }
              >
                {showOverview && (
                  <Card className="min-w-0 gap-0 rounded-2xl">
                    <CardHeader className="border-b border-[color:color-mix(in_srgb,var(--nx-line)_60%,transparent)] px-4 py-3 sm:px-5">
                      <CardTitle className="flex items-center gap-2 text-sm font-semibold text-nx-ink">
                        <Info
                          className="size-4 shrink-0 text-nx-ink-3"
                          strokeWidth={1.5}
                          aria-hidden="true"
                        />
                        {t("apikeys.flagship.detail.overview")}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="px-4 py-4 sm:px-5">
                      <dl className="grid gap-x-5 gap-y-3 text-xs sm:grid-cols-2">
                        <div className="space-y-1">
                          <dt className="text-nx-ink-3">
                            {t("apikeys.flagship.table.environment")}
                          </dt>
                          <dd>
                            <Badge variant={resolveApiKeyEnvironmentBadgeVariant(environment)}>
                              {t(`apikeys.flagship.environments.${environment}`)}
                            </Badge>
                          </dd>
                        </div>
                        {!restricted("useCase") && detail.useCase && (
                          <div className="space-y-1">
                            <dt className="text-nx-ink-3">
                              {t("apikeys.flagship.wizard.useCaseStepLabel")}
                            </dt>
                            <dd className="font-medium text-nx-ink">
                              {t(`apikeys.flagship.useCases.${detail.useCase}`)}
                            </dd>
                          </div>
                        )}
                        {!restricted("prefix") && detail.prefix && (
                          <div className="space-y-1">
                            <dt className="text-nx-ink-3">{t("apikeys.prefix")}</dt>
                            <dd>
                              <code dir="ltr" className="font-mono text-xs font-medium text-nx-ink">
                                {formatApiKeyDisplayPrefix(detail.prefix, detail.environment)}…
                              </code>
                            </dd>
                          </div>
                        )}
                        {!restricted("ownerUserId") &&
                          !restricted("ownerName") &&
                          insights?.creator?.displayName && (
                            <div className="space-y-1">
                              <dt className="text-nx-ink-3">{t("apikeys.flagship.owner.label")}</dt>
                              <dd className="text-nx-ink">
                                {insights.owner?.displayName ??
                                  t("apikeys.flagship.owner.unassigned")}
                                <span className="block text-nx-ink-3">
                                  {t("apikeys.flagship.owner.createdBy", {
                                    name: insights.creator.displayName,
                                  })}
                                </span>
                              </dd>
                            </div>
                          )}
                        {!restricted("allowedOrigins") && (
                          <div className="space-y-1 sm:col-span-2">
                            <dt className="text-nx-ink-3">{t("apikeys.flagship.origins.title")}</dt>
                            <dd>
                              {(detail.allowedOriginsArray ?? []).length > 0 ? (
                                <ul className="flex flex-wrap gap-1.5">
                                  {(detail.allowedOriginsArray ?? []).map((origin) => (
                                    <li
                                      key={origin}
                                      dir="ltr"
                                      className="rounded-md border border-[color:color-mix(in_srgb,var(--nx-line)_65%,transparent)] bg-[color:color-mix(in_srgb,var(--nx-raised)_65%,transparent)] px-2 py-0.5 font-mono text-xs text-nx-ink"
                                    >
                                      {origin}
                                    </li>
                                  ))}
                                </ul>
                              ) : (
                                <span className="text-nx-ink-3">
                                  {t("apikeys.flagship.origins.none")}
                                </span>
                              )}
                            </dd>
                          </div>
                        )}
                      </dl>
                    </CardContent>
                  </Card>
                )}

                <ApiKeyScopesPanel
                  draftState={scopes}
                  detail={detail}
                  isUpdating={vm.isBusy}
                  isSaving={vm.savingEditor === "scopes"}
                  recovery={vm.writeNotice?.kind === "scopes" ? recovery : undefined}
                  catalogFailed={vm.permissionsFailed}
                  catalogPaused={vm.permissionsPaused}
                  onRetryCatalog={() => vm.retryPermissions()}
                  onUpdateScopes={(nextScopes) => vm.update({ scopes: nextScopes })}
                  canUpdate={canUpdate}
                  permissions={vm.permissions}
                  isLoading={vm.isPermissionsLoading}
                />
              </div>

              {/* Row 2: Usage Metrics (4 crisp neutral white cards) | Request Volume (localized ECharts) */}
              {showInsightsWidgets && !restricted("totalHits") && (
                <div className="grid min-w-0 items-stretch gap-4 lg:grid-cols-2">
                  <Card className="min-w-0 gap-0 rounded-2xl">
                    <CardHeader className="border-b border-[color:color-mix(in_srgb,var(--nx-line)_60%,transparent)] px-4 py-3 sm:px-5">
                      <CardTitle className="flex items-center gap-2 text-sm font-semibold text-nx-ink">
                        <Activity
                          className="size-4 shrink-0 text-nx-ink-3"
                          strokeWidth={1.5}
                          aria-hidden="true"
                        />
                        {t("apikeys.flagship.detail.usageMetrics")}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="grid grid-cols-2 gap-3 p-4">
                      <div className="rounded-xl border border-[color:color-mix(in_srgb,var(--nx-line)_70%,transparent)] bg-nx-surface p-3">
                        <div className="flex items-center gap-2">
                          <Activity
                            className="size-3.5 shrink-0 text-nx-ink-3"
                            strokeWidth={1.5}
                            aria-hidden="true"
                          />
                          <span className="truncate text-xs font-medium text-nx-ink-2">
                            {t("apikeys.flagship.detail.requests")}
                          </span>
                        </div>
                        <bdi className="mt-2 block text-xl font-semibold leading-tight tabular-nums text-nx-ink">
                          {formatCompactCount(insights.totalRequests, language)}
                        </bdi>
                        <div className="mt-1 min-h-4">
                          {insights.deltaPct !== null ? (
                            <span
                              className={`inline-flex items-center gap-1 text-xs font-medium tabular-nums ${
                                insights.deltaPct >= 0
                                  ? "text-emerald-700 dark:text-emerald-400"
                                  : "text-rose-700 dark:text-rose-400"
                              }`}
                            >
                              {insights.deltaPct >= 0 ? (
                                <TrendingUp className="size-3" aria-hidden="true" />
                              ) : (
                                <TrendingDown className="size-3" aria-hidden="true" />
                              )}
                              <bdi dir="ltr">
                                {insights.deltaPct >= 0 ? "+" : ""}
                                {insights.deltaPct.toFixed(1)}%
                              </bdi>
                            </span>
                          ) : (
                            <span className="text-xs text-nx-ink-3">—</span>
                          )}
                        </div>
                      </div>
                      <div className="rounded-xl border border-[color:color-mix(in_srgb,var(--nx-line)_70%,transparent)] bg-nx-surface p-3">
                        <div className="flex items-center gap-2">
                          <CheckCircle2
                            className="size-3.5 shrink-0 text-nx-ink-3"
                            strokeWidth={1.5}
                            aria-hidden="true"
                          />
                          <span className="truncate text-xs font-medium text-nx-ink-2">
                            {t("apikeys.flagship.detail.successRate")}
                          </span>
                        </div>
                        <bdi
                          dir="ltr"
                          className="mt-2 block text-xl font-semibold leading-tight tabular-nums text-nx-ink"
                        >
                          {insights.successRatePct !== null
                            ? `${insights.successRatePct.toFixed(2)}%`
                            : "—"}
                        </bdi>
                        <div className="mt-1 min-h-4 text-xs text-nx-ink-3">—</div>
                      </div>
                      <div className="rounded-xl border border-[color:color-mix(in_srgb,var(--nx-line)_70%,transparent)] bg-nx-surface p-3">
                        <div className="flex items-center gap-2">
                          <Timer
                            className="size-3.5 shrink-0 text-nx-ink-3"
                            strokeWidth={1.5}
                            aria-hidden="true"
                          />
                          <span className="truncate text-xs font-medium text-nx-ink-2">
                            {t("apikeys.flagship.detail.avgLatency")}
                          </span>
                        </div>
                        <div className="mt-2 flex items-baseline gap-1 text-xl font-semibold leading-tight tabular-nums text-nx-ink">
                          {insights.avgLatencyMs !== null ? (
                            <>
                              <bdi dir="ltr">
                                {number.format(Math.round(insights.avgLatencyMs))}
                              </bdi>
                              <span className="text-xs font-medium text-nx-ink-3">
                                {t("apikeys.stats.milliseconds")}
                              </span>
                            </>
                          ) : (
                            "—"
                          )}
                        </div>
                        <div className="mt-1 min-h-4 text-xs text-nx-ink-3">—</div>
                      </div>
                      <div className="rounded-xl border border-[color:color-mix(in_srgb,var(--nx-line)_70%,transparent)] bg-nx-surface p-3">
                        <div className="flex items-center gap-2">
                          <TriangleAlert
                            className="size-3.5 shrink-0 text-nx-ink-3"
                            strokeWidth={1.5}
                            aria-hidden="true"
                          />
                          <span className="truncate text-xs font-medium text-nx-ink-2">
                            {t("apikeys.flagship.detail.errorRate")}
                          </span>
                        </div>
                        <bdi
                          dir="ltr"
                          className="mt-2 block text-xl font-semibold leading-tight tabular-nums text-nx-ink"
                        >
                          {insights.errorRatePct !== null
                            ? `${insights.errorRatePct.toFixed(2)}%`
                            : "—"}
                        </bdi>
                        <div className="mt-1 min-h-4 text-xs text-nx-ink-3">—</div>
                      </div>
                    </CardContent>
                  </Card>

                  {showChart && (
                    <Card className="flex min-w-0 flex-col gap-0 rounded-2xl">
                      <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 space-y-0 border-b border-[color:color-mix(in_srgb,var(--nx-line)_60%,transparent)] px-4 py-3 sm:px-5">
                        <CardTitle className="flex items-center gap-2 text-sm font-semibold text-nx-ink">
                          <ChartNoAxesCombined
                            className="size-4 shrink-0 text-nx-ink-3"
                            strokeWidth={1.5}
                            aria-hidden="true"
                          />
                          {t("apikeys.flagship.detail.requestVolume")}
                        </CardTitle>
                        <ToggleGroup
                          type="single"
                          preset="segmented"
                          dir={direction}
                          size="sm"
                          value={String(insightsDays)}
                          onValueChange={(next) => {
                            const parsed = INSIGHTS_WINDOWS.find((w) => String(w) === next);
                            if (parsed) setInsightsDays(parsed);
                          }}
                          aria-label={t("apikeys.flagship.detail.requestVolume")}
                        >
                          {INSIGHTS_WINDOWS.map((windowDays) => (
                            <ToggleGroupItem
                              key={windowDays}
                              value={String(windowDays)}
                              className="px-2.5 text-xs"
                            >
                              {t(`apikeys.flagship.detail.days${windowDays}`)}
                            </ToggleGroupItem>
                          ))}
                        </ToggleGroup>
                      </CardHeader>
                      <CardContent className="flex flex-1 flex-col justify-end p-4">
                        {volumePeakPoint && (
                          <div className="mb-2 flex items-center justify-end">
                            <div className="inline-flex items-center gap-2 rounded-lg border border-[color:color-mix(in_srgb,var(--nx-line)_70%,transparent)] bg-nx-surface px-2.5 py-1 text-[11px] shadow-[0_1px_2px_rgba(16,24,40,0.05)]">
                              <span
                                className="size-2 shrink-0 rounded-full bg-nx-accent-fill"
                                aria-hidden="true"
                              />
                              <span className="font-medium text-nx-ink-3">
                                {formatLocalizedChartDate(volumePeakPoint.date, language)}
                              </span>
                              <span className="font-semibold text-nx-ink tabular-nums">
                                {t("apikeys.flagship.intelligence.peakCallout", {
                                  count: number.format(volumePeakPoint.requests),
                                })}
                              </span>
                            </div>
                          </div>
                        )}
                        <SectionState
                          isLoading={insightsVm.isFetching && volumeData.length === 0}
                          isEmpty={volumeData.length === 0}
                          emptyMessage={t("apikeys.chart.noData")}
                          height={164}
                          skeletonType="chart"
                        >
                          <ScripeAreaChart
                            ariaLabel={t("apikeys.flagship.detail.requestVolume")}
                            data={volumeData}
                            xKey="date"
                            height={164}
                            showLegend={false}
                            showPeakMarker
                            yTickFormatter={(val) => formatCompactCount(val, language)}
                            xTickFormatter={(val) => formatLocalizedChartDate(val, language)}
                            tooltipLabelFormatter={(val) =>
                              formatLocalizedChartTooltipDate(val, language)
                            }
                            series={[
                              {
                                key: "requests",
                                label: t("apikeys.flagship.detail.requests"),
                                color: "var(--nx-accent-fill)",
                                areaOpacity: 0.42,
                                areaEndOpacity: 0.02,
                                lineWidth: 2,
                                showSymbol: true,
                              },
                            ]}
                          />
                        </SectionState>
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}

              {showChart &&
                (!unused || vm.chartFailed) &&
                (vm.chartFailed ? (
                  <RetryNotice message={t("apikeys.error.chart")} retry={() => vm.retryChart()} />
                ) : (
                  !(showInsightsWidgets && !restricted("totalHits") && volumeData.length > 0) && (
                    <ApiKeyChartSection
                      view={vm.chartView}
                      onViewChange={vm.setChartView}
                      range={vm.chartRange}
                      data={vm.chartData}
                      isLoading={vm.isChartLoading}
                      onRangeChange={vm.handleChartRangeChange}
                    />
                  )
                ))}

              {/* Row 3: Recent Activity | Editorial Audit Timeline */}
              {showInsightsWidgets && (
                <div className="grid min-w-0 items-stretch gap-4 lg:grid-cols-12">
                  {showActivity && (
                    <div className="min-w-0 lg:col-span-7">
                      <ApiKeyRecentActivityCard
                        items={insights.recentActivity}
                        isLoading={insightsVm.isLoading}
                        onViewAll={() => setActiveTab("requests")}
                      />
                    </div>
                  )}
                  <Card
                    className={
                      showActivity
                        ? "min-w-0 gap-0 rounded-2xl lg:col-span-5"
                        : "min-w-0 gap-0 rounded-2xl lg:col-span-12"
                    }
                  >
                    <CardHeader className="border-b border-[color:color-mix(in_srgb,var(--nx-line)_60%,transparent)] px-4 py-3 sm:px-5">
                      <CardTitle className="flex items-center gap-2 text-sm font-semibold text-nx-ink">
                        <History
                          className="size-4 shrink-0 text-nx-ink-3"
                          strokeWidth={1.5}
                          aria-hidden="true"
                        />
                        {t("apikeys.flagship.detail.auditTimeline")}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="px-4 py-4 sm:px-5">
                      <AuditTimelineList
                        items={auditItems}
                        variant="editorial"
                        isLoading={insightsVm.isLoading}
                        emptyMessage={t("apikeys.flagship.detail.auditEmpty")}
                      />
                    </CardContent>
                  </Card>
                </div>
              )}
            </div>

            {/* Sticky Unified Security Posture Right Rail */}
            {!vm.detailPaused && (
              <aside
                aria-label={t("apikeys.flagship.posture.title")}
                className="min-w-0 space-y-4 self-start lg:sticky lg:top-6 xl:col-span-4"
              >
                <SecurityPostureCard
                  eyebrow={t("apikeys.flagship.posture.eyebrow")}
                  title={t("apikeys.flagship.posture.title")}
                  score={posture.score}
                  maxScore={posture.maxScore}
                  grade={posture.grade}
                  gradeLabel={postureCardProps.gradeLabel}
                  gaugeAriaLabel={t("apikeys.flagship.posture.title")}
                  visual="segments"
                  checks={postureCardProps.checks}
                  recommendations={postureCardProps.recommendations}
                  recommendationsTitle={t("apikeys.flagship.posture.recommendationsTitle")}
                  footer={
                    <div className="space-y-3">
                      {postureCardProps.recommendations.length === 0 && (
                        <div className="space-y-2.5">
                          <div className="text-xs font-semibold text-nx-ink">
                            {t("apikeys.flagship.posture.recommendationsTitle")}
                          </div>
                          <ul className="m-0 list-none space-y-2.5 p-0 text-xs">
                            {(
                              [
                                ["rotate", RefreshCw],
                                ["scopes", ShieldCheck],
                                ["monitor", Activity],
                                ["environments", Layers],
                              ] as const
                            ).map(([item, RecIcon]) => (
                              <li key={item} className="flex items-start gap-2.5 leading-snug">
                                <RecIcon
                                  className="mt-0.5 size-4 shrink-0 text-nx-ink-3"
                                  strokeWidth={1.6}
                                  aria-hidden="true"
                                />
                                <div className="min-w-0 space-y-0.5">
                                  <div className="font-medium text-nx-ink">
                                    {t(`apikeys.flagship.posture.hygiene.${item}`)}
                                  </div>
                                  <div className="text-[11px] text-nx-ink-3">
                                    {t(`apikeys.flagship.posture.hygiene.${item}Desc`)}
                                  </div>
                                </div>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      <ApiKeySetupGuideLink
                        label={t("apikeys.flagship.edit.securityGuide")}
                        className="h-auto p-0 text-xs font-medium text-[#3f6212] hover:bg-transparent hover:underline dark:text-nx-accent"
                      />
                    </div>
                  }
                  className="rounded-2xl"
                />
              </aside>
            )}
          </div>
        </TabsContent>

        {showActivity && (
          <TabsContent value="requests" className="mt-0 min-w-0 focus-visible:outline-none">
            {vm.activityFailed ? (
              <RetryNotice message={t("apikeys.error.activity")} retry={vm.refetchActivity} />
            ) : (
              <ApiKeyActivityLog
                activity={vm.activity}
                isLoading={vm.isActivityLoading}
                params={vm.activityParams}
                onPageChange={vm.handleActivityPageChange}
                onFilterChange={vm.handleActivityFilterChange}
                onSortChange={vm.handleActivitySortChange}
                onRefresh={vm.refetchActivity}
              />
            )}
          </TabsContent>
        )}

        <TabsContent value="access" className="mt-0 min-w-0 space-y-4 focus-visible:outline-none">
          {active && !vm.verifyingDetail && !vm.detailError && (
            <>
              <ApiKeyQuickStart
                firstUse={unused && showChart && !vm.chartFailed}
                environment={detail.environment}
                scopes={detail.scopesList}
                canonicalApiBaseUrl={endpointsVm.data?.canonicalApiBaseUrl}
                whoamiPath={endpointsVm.data?.whoamiPath}
                openApiSpecPath={endpointsVm.data?.openApiSpecPath}
              />
              <ApiKeyUnlockedEndpointsPanel
                data={endpointsVm.data}
                isLoading={endpointsVm.isLoading}
                isUnavailable={endpointsVm.isUnavailable}
                isDenied={endpointsVm.isDenied}
                isScopesRestricted={restricted("scopes")}
              />
            </>
          )}

          <ApiKeySettingsPanel
            draftState={settings}
            detail={detail}
            isUpdating={vm.isBusy}
            isSaving={vm.savingEditor === "settings"}
            recovery={vm.writeNotice?.kind === "settings" ? recovery : undefined}
            onUpdate={vm.update}
            canUpdate={canUpdate}
          />
          <ApiKeyScopeHistory detail={detail} />

          <ApiKeyDangerZone
            detail={detail}
            onRevoke={requestRevoke}
            onDeletePermanently={async () => {
              if (await vm.deleteKey()) router.push("/integrations/apikeys");
            }}
            busy={vm.isBusy}
            canRevoke={vm.canRevoke}
            canDeletePermanently={canDelete}
          />
        </TabsContent>
      </Tabs>
      {vm.canRevoke && active && (
        <RevokeApiKeyDialog
          name={detail.name}
          open={revokeFor === detail}
          disabled={vm.isBusy}
          onCancel={() => setRevokeFor(null)}
          onConfirm={() => {
            if (revokeFor !== detail) return;
            setRevokeFor(null);
            void vm.revokeKey();
          }}
          restoreFocus={() => {
            const button = trigger.current;
            if (button?.isConnected && !button.matches(":disabled")) button.focus();
            else headingRef.current?.focus();
          }}
        />
      )}
      <RotateKeyDialog
        rotatedKey={vm.rotatedKey}
        onClose={vm.clearRotatedKey}
        restoreFocus={() => headingRef.current?.focus()}
      />
    </div>
  );
}
