"use client";

import React, { Component, type ReactNode } from "react";
import { AlertTriangle } from "lucide-react";
import { Card } from "@core/ui/card";
import { QueryUiStateFrame } from "@core/ui/loading-region";
import {
  ChartCardSkeleton,
  KpiRowSkeleton,
  WidgetListSkeleton,
} from "@core/ui/skeleton-composites";
import type { ResolvedQueryUiState } from "@core/query/queryUiStateTypes";
import { useI18n } from "@core/providers/i18n-provider";
import { appLogger } from "@core/common/logger";
import type { TenantOverviewWidgetItem } from "./tenantCustomizationTypes";
import type { TenantOverviewData, TenantLoginActivityItem } from "./tenantTypes";
import { TenantHeroBanner } from "./TenantHeroBanner";
import { TenantKpiCards } from "./TenantKpiCards";
import { TenantGetStartedSteps } from "./TenantGetStartedSteps";
import { TenantProductsSection } from "./TenantProductsSection";
import { TenantUsageGrid } from "./TenantUsageGrid";
import { TenantActivityCharts } from "./TenantActivityCharts";
import { TenantNeedsAttention } from "./TenantNeedsAttention";
import { TenantQuickActions } from "./TenantQuickActions";
import { TenantRecentActivityFeed } from "./TenantRecentActivityFeed";
import { TenantSystemNotices } from "./TenantSystemNotices";
import { TenantSuccessPartnerCard } from "./TenantSuccessPartnerCard";

/**
 * Isolated Widget Error Boundary
 * Ensures a single failing widget never crashes the surrounding dashboard.
 */
interface WidgetErrorBoundaryProps {
  widgetTitle: string;
  errorFallbackMessage: string;
  children: ReactNode;
}

interface WidgetErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

class WidgetErrorBoundary extends Component<WidgetErrorBoundaryProps, WidgetErrorBoundaryState> {
  constructor(props: WidgetErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): WidgetErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    appLogger.error(`[SCRIPE Widget Error] ${this.props.widgetTitle}`, {
      error: error.message,
      componentStack: errorInfo.componentStack,
    });
  }

  render() {
    if (this.state.hasError) {
      return (
        <Card className="flex min-h-[140px] flex-col items-center justify-center gap-2 border-destructive/20 bg-destructive/5 p-4 text-center">
          <AlertTriangle className="h-5 w-5 text-destructive" />
          <p className="text-xs font-semibold text-destructive">{this.props.widgetTitle}</p>
          <p className="text-[11px] text-nx-ink-3">{this.props.errorFallbackMessage}</p>
        </Card>
      );
    }
    return this.props.children;
  }
}

interface TenantWidgetRendererProps {
  item: TenantOverviewWidgetItem;
  data: TenantOverviewData;
  loginActivity?: TenantLoginActivityItem[];
  isPresentationMode?: boolean;
  /** Optional semantic query UI state governing loading/empty/error/refresh frames. */
  uiState?: Pick<ResolvedQueryUiState<unknown, unknown>, "state" | "error">;
  /** Optional retry callback wired to widget-level ErrorMessage frames. */
  onRetry?: () => void;
}

function getWidgetSkeleton(widgetId: TenantOverviewWidgetItem["widgetId"]): ReactNode {
  switch (widgetId) {
    case "kpiCards":
    case "usageGrid":
      return <KpiRowSkeleton count={4} columns={4} />;
    case "heroBanner":
      return <KpiRowSkeleton count={1} columns={1} compact />;
    case "activityCharts":
      return <ChartCardSkeleton variant="area" height={176} showHeaderAction={false} />;
    case "needsAttention":
      return <WidgetListSkeleton rows={3} showAvatar={false} showMeta={false} />;
    case "recentActivity":
    default:
      return <WidgetListSkeleton rows={4} showAvatar showMeta={false} />;
  }
}

export function TenantWidgetRenderer({
  item,
  data,
  loginActivity,
  isPresentationMode,
  uiState,
  onRetry,
}: TenantWidgetRendererProps) {
  const { t } = useI18n();
  const title = item.customTitle || item.widgetId;

  const renderWidgetContent = () => {
    switch (item.widgetId) {
      case "heroBanner":
        return (
          <TenantHeroBanner
            tenantName={data.tenantName}
            readinessPercent={data.readinessPercent}
            setupStepsCompleted={data.setupStepsCompleted}
            setupStepsTotal={data.setupStepsTotal}
            metaPills={data.metaPills}
            readinessChecks={data.readinessChecks}
          />
        );

      case "kpiCards":
        return <TenantKpiCards kpis={data.kpis} />;

      case "getStarted":
        return (
          <TenantGetStartedSteps
            steps={data.steps}
            completedCount={data.setupStepsCompleted}
            totalCount={data.setupStepsTotal}
          />
        );

      case "needsAttention":
        return <TenantNeedsAttention alerts={data.alerts} />;

      case "products":
        return <TenantProductsSection products={data.products} />;

      case "quickActions":
        return <TenantQuickActions actions={data.quickActions} />;

      case "usageGrid":
        return <TenantUsageGrid quotas={data.quotas} />;

      case "recentActivity":
        return <TenantRecentActivityFeed activityFeed={data.activityFeed} />;

      case "activityCharts": {
        const rawChartType =
          typeof item.settings?.chartType === "string"
            ? item.settings.chartType.trim().toLowerCase()
            : "";
        const resolvedChartType =
          rawChartType === "area" || rawChartType === "bar" || rawChartType === "line"
            ? rawChartType
            : "bar";
        return (
          <TenantActivityCharts
            loginActivity={loginActivity}
            isPresentationMode={isPresentationMode}
            chartType={resolvedChartType}
          />
        );
      }

      case "systemNotices":
        return <TenantSystemNotices notices={data.systemNotices} />;

      case "successPartner":
        return <TenantSuccessPartnerCard />;

      default:
        return (
          <Card className="flex min-h-[100px] items-center justify-center border-nx-line bg-nx-surface p-4 text-xs text-nx-ink-3">
            {t("tenantCommandCenter.widgets.unknown") || "Unknown widget component"}
          </Card>
        );
    }
  };

  const content = renderWidgetContent();
  const isAsyncWidget =
    item.widgetId === "heroBanner" ||
    item.widgetId === "kpiCards" ||
    item.widgetId === "needsAttention" ||
    item.widgetId === "usageGrid" ||
    item.widgetId === "recentActivity" ||
    item.widgetId === "activityCharts";

  const frameState =
    item.widgetId === "activityCharts" &&
    isPresentationMode &&
    uiState?.state !== "scope-switch" &&
    uiState?.state !== "denied"
      ? "ready"
      : uiState;

  return (
    <WidgetErrorBoundary
      widgetTitle={title}
      errorFallbackMessage={t("tenantCommandCenter.widgets.renderError")}
    >
      {isAsyncWidget && frameState ? (
        <QueryUiStateFrame
          state={frameState}
          skeleton={getWidgetSkeleton(item.widgetId)}
          onRetry={onRetry}
          testId={`widget-state-${item.widgetId}`}
        >
          {content}
        </QueryUiStateFrame>
      ) : (
        content
      )}
    </WidgetErrorBoundary>
  );
}
