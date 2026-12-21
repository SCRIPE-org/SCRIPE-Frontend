"use client";

/**
 * Login Activity Chart
 *
 * Area chart showing successful vs failed logins over time.
 * Uses the governed Apache ECharts Canvas chart primitive.
 */
import { useMemo, memo } from "react";
import type { LoginActivityPoint } from "../../domain/entities/DashboardEntities";
import { useI18n } from "@core/providers/i18n-provider";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@core/ui/card";
import { SectionState } from "@core/ui/section-state";
import { ScripeAreaChart, chartColor } from "@core/ui/chart";
import { TrendingUp } from "lucide-react";
import { formatDateUtc } from "@core/common/utils";

interface Props {
  data: LoginActivityPoint[];
  isLoading: boolean;
  error?: Error | null;
  onRetry?: () => void;
  chartPalette?: string[];
}

/**
 * Exported constant defining parameters and fields for login activity chart configurations.
 */
export const LoginActivityChart = memo(function LoginActivityChart({
  data,
  isLoading,
  error,
  onRetry,
  chartPalette,
}: Props) {
  const { t } = useI18n();

  // Use palette colors if provided, otherwise fall back to the fixed slots.
  const successColor = chartPalette?.[0] || chartColor(2);
  const failedColor = chartPalette?.[4] || chartColor(5);

  const series = useMemo(
    () => [
      {
        key: "successCount",
        label: t("dashboard.loginActivity.successful"),
        color: successColor,
        areaOpacity: 0.3,
        areaEndOpacity: 0.04,
        lineWidth: 2,
      },
      {
        key: "failedCount",
        label: t("dashboard.loginActivity.failed"),
        color: failedColor,
        areaOpacity: 0.3,
        areaEndOpacity: 0.04,
        lineWidth: 2,
      },
    ],
    [t, successColor, failedColor],
  );

  const chartData = useMemo(
    () =>
      data.map((point) => ({
        date: formatDateUtc(point.date),
        successCount: point.successCount,
        failedCount: point.failedCount,
      })),
    [data],
  );

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-nx-ink-2" aria-hidden="true" />
          <div>
            <CardTitle>{t("dashboard.loginActivity.title")}</CardTitle>
            <CardDescription>{t("dashboard.loginActivity.description")}</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <SectionState
          isLoading={isLoading}
          error={error}
          onRetry={onRetry}
          isEmpty={data.length === 0}
          height={300}
        >
          <ScripeAreaChart
            ariaLabel={t("dashboard.loginActivity.title")}
            data={chartData}
            xKey="date"
            height={300}
            allowDecimals={false}
            series={series}
          />
        </SectionState>
      </CardContent>
    </Card>
  );
});
