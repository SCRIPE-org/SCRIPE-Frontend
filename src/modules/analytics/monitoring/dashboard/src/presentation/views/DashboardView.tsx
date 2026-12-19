"use client";

/**
 * Dashboard View — Hub with Tab Navigation
 *
 * The central dashboarding hub with tabs:
 *  - Overview: KPIs, charts, recent changes (inline)
 *  - Audit: Embedded AuditView
 *  - Security: Embedded SecurityDashboardView
 *  - Analytics: Embedded TenantAnalyticsView
 *
 * Each tab lazy-loads its content.
 * Individual route pages (/audit, /security, /analytics) still work standalone.
 */
import { useState } from "react";
import dynamic from "@core/routing/dynamic";
import { useDashboardViewModel } from "../viewmodels/useDashboardViewModel";
import { useDashboardRealtime } from "../viewmodels/useDashboardRealtime";
import { useDashboardTheme } from "../hooks/useDashboardTheme";
import { useI18n } from "@core/providers/i18n-provider";
import { usePermission } from "@core/hooks/use-permission";
import { SYSTEM_PERMISSIONS } from "@core/common/types/permissions";
import { KPICardsSection } from "../components/KPICardsSection";
import { DashboardStudioPanel } from "../components/DashboardStudioPanel";
import { Badge } from "@core/ui/badge";
import {
  ChartCardSkeleton,
  DashboardOverviewSkeleton,
  TableSkeleton,
  WidgetListSkeleton,
} from "@core/ui/skeleton-composites";
import { Button } from "@core/ui/button";
import { PageHeader } from "@core/ui/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@core/ui/tabs";
import {
  Radio,
  FileDown,
  Settings2,
  Shield,
  BarChart3,
  ScrollText,
  LayoutDashboard,
} from "lucide-react";
import { CurrencyDisplayToggle } from "@core/ui/currency-display-toggle";
import { useAppStore } from "@core/store/useAppStore";
import { useModuleLocales } from "@core/hooks/use-module-locales";

// Lazy-load heavy chart/section components (not above-the-fold)
const LoginActivityChart = dynamic(
  () => import("../components/LoginActivityChart").then((m) => ({ default: m.LoginActivityChart })),
  { loading: () => <ChartCardSkeleton variant="area" height={280} /> },
);
const EventDistributionChart = dynamic(
  () =>
    import("../components/EventDistributionChart").then((m) => ({
      default: m.EventDistributionChart,
    })),
  { loading: () => <ChartCardSkeleton variant="donut" height={280} /> },
);
const RecentChangesSection = dynamic(
  () =>
    import("../components/RecentChangesSection").then((m) => ({ default: m.RecentChangesSection })),
  { loading: () => <WidgetListSkeleton rows={5} showAvatar showMeta /> },
);
const MonitoringExportDialog = dynamic(
  () =>
    import("@modules/monitoring/core").then((m) => ({
      default: m.MonitoringExportDialog,
    })),
  { loading: () => null },
);

// Lazy-load embedded sub-views
const AuditView = dynamic(
  () => import("@modules/monitoring/audit").then((m) => ({ default: m.AuditView })),
  { loading: () => <TableSkeleton columns={5} rows={6} /> },
);
const SecurityDashboardView = dynamic(
  () => import("@modules/monitoring/security").then((m) => ({ default: m.SecurityDashboardView })),
  { loading: () => <DashboardOverviewSkeleton kpiCount={4} charts={2} /> },
);
const TenantAnalyticsView = dynamic(
  () => import("@modules/monitoring/analytics").then((m) => ({ default: m.TenantAnalyticsView })),
  { loading: () => <DashboardOverviewSkeleton kpiCount={4} charts={2} /> },
);

// A live-status dot reads its state through colour alone — it does not pulse
// forever, which would turn "connecting" into permanent decoration instead of
// a transient state.
const connectionColors = {
  connected: "bg-success",
  connecting: "bg-warning",
  reconnecting: "bg-warning",
  disconnected: "bg-destructive",
} as const;

/**
 * Presentation UI component rendering the dashboard view.
 * Arranges layout boundaries and accessibility targets (WCAG, tab index) using the core design library (@core/ui/*).
 */
export function DashboardView() {
  useModuleLocales(() => import("../../../locales"), "dashboard");

  const hasSecurityPerm = usePermission(SYSTEM_PERMISSIONS.SECURITY_VIEW);
  const hasAuditPerm = usePermission(SYSTEM_PERMISSIONS.AUDIT_VIEW);
  const vm = useDashboardViewModel();
  const { connectionState } = useDashboardRealtime();
  const { t, direction } = useI18n();
  const [exportOpen, setExportOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");

  // ── Dashboard Theming (M9) ──
  const theme = useDashboardTheme();
  const { config, layoutClasses, cardClasses } = theme;
  const admin = useAppStore((s) => s.user);

  // ── Greeting Resolution ──
  const resolvedGreeting = (() => {
    if (!config.greeting.enabled) return null;
    const name = admin?.firstName || admin?.username || "";
    const text = config.greeting.text
      ? config.greeting.text.replace("{name}", name)
      : `${t("dashboard.greeting")}, ${name}`;
    const subtitle = config.greeting.subtitle || t("dashboard.greetingSubtitle");
    return { text, subtitle };
  })();

  return (
    <div className={layoutClasses.pageSpacing} dir={direction}>
      {/* DashboardView is the hub route itself (never embedded elsewhere), so
          its PageHeader always renders — unlike the three tabs it embeds. */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <PageHeader
          icon={LayoutDashboard}
          title={resolvedGreeting ? resolvedGreeting.text : t("dashboard.title")}
          description={resolvedGreeting ? resolvedGreeting.subtitle : t("dashboard.subtitle")}
          actions={
            <>
              <CurrencyDisplayToggle />
              <Button
                variant="outline"
                size="sm"
                onClick={() => setExportOpen(true)}
                className="gap-1.5"
              >
                <FileDown className="h-4 w-4" aria-hidden="true" />
                {t("export.button")}
              </Button>
              {/* Dashboard Studio Trigger */}
              <Button
                variant="outline"
                size="sm"
                onClick={() => theme.setIsStudioOpen(true)}
                className="gap-1.5"
              >
                <Settings2 className="h-4 w-4" aria-hidden="true" />
                {t("dashboard.studio.openButton")}
              </Button>
              <Badge variant="outline" className="flex items-center gap-1.5 text-xs">
                <span
                  className={`h-2 w-2 rounded-full ${connectionColors[connectionState]}`}
                  aria-hidden="true"
                />
                <Radio className="h-3 w-3" aria-hidden="true" />
                {t(`audit.realtime.${connectionState}`)}
              </Badge>
            </>
          }
          tabs={
            <TabsList className="grid w-full grid-cols-4 lg:inline-grid lg:w-auto">
              <TabsTrigger value="overview" className="gap-1.5">
                <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                {t("dashboard.tabs.overview")}
              </TabsTrigger>
              {hasAuditPerm && (
                <TabsTrigger value="audit" className="gap-1.5">
                  <ScrollText className="h-4 w-4" aria-hidden="true" />
                  {t("dashboard.tabs.audit")}
                </TabsTrigger>
              )}
              {hasSecurityPerm && (
                <TabsTrigger value="security" className="gap-1.5">
                  <Shield className="h-4 w-4" aria-hidden="true" />
                  {t("dashboard.tabs.security")}
                </TabsTrigger>
              )}
              <TabsTrigger value="analytics" className="gap-1.5">
                <BarChart3 className="h-4 w-4" aria-hidden="true" />
                {t("dashboard.tabs.analytics")}
              </TabsTrigger>
            </TabsList>
          }
        />

        {/* ── Overview Tab ── */}
        <TabsContent value="overview" className="mt-6 space-y-6">
          {/* KPI Cards Row — themed */}
          <KPICardsSection
            data={vm.summary.data}
            isLoading={vm.summary.isLoading}
            error={vm.summary.error}
            onRetry={() => vm.summary.refetch()}
            cardClasses={cardClasses}
            gridClasses={layoutClasses.kpiGrid}
            chartPalette={config.charts.colorPalette}
          />

          {/* Charts Row: Login Activity + Event Distribution */}
          {(config.sections.loginActivity || config.sections.eventDistribution) && (
            <div className={`grid grid-cols-1 lg:grid-cols-3 ${layoutClasses.sectionGap}`}>
              {config.sections.loginActivity && (
                <div className="lg:col-span-2">
                  <LoginActivityChart
                    data={vm.loginActivity.data ?? []}
                    isLoading={vm.loginActivity.isLoading}
                    error={vm.loginActivity.error}
                    onRetry={() => vm.loginActivity.refetch()}
                    chartPalette={config.charts.colorPalette}
                  />
                </div>
              )}
              {config.sections.eventDistribution && (
                <div>
                  <EventDistributionChart
                    data={vm.eventDistribution.data ?? []}
                    isLoading={vm.eventDistribution.isLoading}
                    error={vm.eventDistribution.error}
                    onRetry={() => vm.eventDistribution.refetch()}
                    chartPalette={config.charts.colorPalette}
                  />
                </div>
              )}
            </div>
          )}

          {/* Recent Changes */}
          {config.sections.recentChanges && (
            <RecentChangesSection
              data={vm.recentChanges.data ?? []}
              isLoading={vm.recentChanges.isLoading}
              error={vm.recentChanges.error}
              onRetry={() => vm.recentChanges.refetch()}
            />
          )}
        </TabsContent>

        {/* ── Audit Tab ── */}
        {hasAuditPerm && (
          <TabsContent value="audit" className="mt-6">
            <AuditView />
          </TabsContent>
        )}

        {/* ── Security Tab ── */}
        {hasSecurityPerm && (
          <TabsContent value="security" className="mt-6">
            <SecurityDashboardView />
          </TabsContent>
        )}

        {/* ── Analytics Tab ── */}
        <TabsContent value="analytics" className="mt-6">
          <TenantAnalyticsView />
        </TabsContent>
      </Tabs>

      {/* Export Dialog */}
      <MonitoringExportDialog
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        endpoint={vm.exportEndpoint}
        titleKey="export.overview.title"
        descriptionKey="export.overview.description"
      />

      {/* Dashboard Studio Panel */}
      <DashboardStudioPanel
        open={theme.isStudioOpen}
        onClose={() => theme.setIsStudioOpen(false)}
        draft={theme.draft}
        onUpdateNested={theme.updateNested}
        onSave={theme.saveDraft}
        onDiscard={theme.discardDraft}
        onReset={theme.resetToDefault}
        isSaving={theme.isSaving}
        onBuilderCanvasChange={(canvas) => theme.updateDraft("builderCanvas", canvas)}
      />
    </div>
  );
}
