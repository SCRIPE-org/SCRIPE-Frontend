"use client";

import React from "react";
import { TrendingUp, BarChart3, ChevronRight } from "lucide-react";
import Link from "@core/routing/link";
import { useI18n } from "@core/providers/i18n-provider";
import { Card } from "@core/ui/card";
import type { TenantLoginActivityItem } from "./tenantTypes";

interface TenantActivityChartsProps {
  loginActivity?: TenantLoginActivityItem[];
  isPresentationMode?: boolean;
  chartType?: "area" | "bar" | "line";
}

export function TenantActivityCharts({
  loginActivity,
  isPresentationMode = false,
  chartType = "bar",
}: TenantActivityChartsProps) {
  const { t } = useI18n();

  const livePoints =
    !isPresentationMode && loginActivity && loginActivity.length > 0
      ? loginActivity.slice(-10)
      : null;

  const maxCount = livePoints
    ? Math.max(1, ...livePoints.map((p) => (p.successCount ?? p.count ?? 0) + (p.failedCount || 0)))
    : 1;

  return (
    <div className="charts-container-grid">
      {/* 1. Organization Growth (Multi-line SVG Chart) */}
      <Card className="min-w-0 overflow-hidden border-nx-line bg-nx-surface p-4 text-nx-ink hover:border-nx-line-hi sm:p-5">
        <div className="mb-2 flex min-w-0 flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-nx-md"
              style={{
                background: "color-mix(in oklch, var(--info) 12%, transparent)",
                color: "var(--info)",
              }}
            >
              <TrendingUp className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h3 className="truncate text-sm font-semibold text-nx-ink">
                {t("tenantCommandCenter.charts.growthTitle") || "Organization Growth"}
              </h3>
              <p className="truncate text-xs text-nx-ink-3">
                {t("tenantCommandCenter.charts.growthSubtitle") ||
                  "Members, bookings and active staff over the last 30 days."}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-3 text-xs font-medium text-nx-ink-3">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-info" />
              {t("tenantCommandCenter.charts.members") || "Members"}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-success" />
              {t("tenantCommandCenter.charts.bookings") || "Bookings"}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-nx-accent-fill" />
              {t("tenantCommandCenter.charts.staff") || "Staff"}
            </span>
          </div>
        </div>

        {/* Growth SVG Chart */}
        <div className="h-44 w-full pt-1">
          <svg className="h-full w-full overflow-visible" viewBox="0 0 620 190">
            <g className="stroke-nx-line" strokeWidth="1">
              <line x1="32" y1="25" x2="600" y2="25" strokeDasharray="3 3" />
              <line x1="32" y1="68" x2="600" y2="68" strokeDasharray="3 3" />
              <line x1="32" y1="111" x2="600" y2="111" strokeDasharray="3 3" />
              <line x1="32" y1="154" x2="600" y2="154" />
            </g>

            {/* Curves */}
            <path
              d="M35 145 C90 140 105 118 150 120 S220 94 270 98 S340 75 395 84 S470 67 520 74 S565 59 598 61"
              fill="none"
              stroke="var(--info)"
              strokeWidth="2.6"
            />
            <path
              d="M35 159 C90 152 118 142 155 143 S218 125 268 132 S336 112 392 120 S455 105 514 113 S565 97 598 101"
              fill="none"
              stroke="var(--success)"
              strokeWidth="2.6"
            />
            <path
              d="M35 169 C100 168 120 159 160 163 S220 149 270 154 S340 143 395 148 S465 138 520 143 S570 136 598 137"
              fill="none"
              stroke="var(--primary)"
              strokeWidth="2.6"
            />

            <g className="select-none fill-nx-ink-3 font-mono text-[10px]">
              <text x="34" y="180">
                Aug 18
              </text>
              <text x="175" y="180">
                Aug 25
              </text>
              <text x="320" y="180">
                Sep 1
              </text>
              <text x="463" y="180">
                Sep 8
              </text>
              <text x="565" y="180">
                Sep 15
              </text>
            </g>
          </svg>
        </div>
      </Card>

      {/* 2. Login Activity (Bar Chart) */}
      <Card className="min-w-0 overflow-hidden border-nx-line bg-nx-surface p-4 text-nx-ink hover:border-nx-line-hi sm:p-5">
        <div className="mb-2 flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div
              className="flex h-9 w-9 items-center justify-center rounded-nx-md"
              style={{
                background: "color-mix(in oklch, var(--success) 12%, transparent)",
                color: "var(--success)",
              }}
            >
              <BarChart3 className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-nx-ink">
                {t("tenantCommandCenter.charts.loginTitle") || "Login Activity"}
              </h3>
              <p className="text-xs text-nx-ink-3">
                {t("tenantCommandCenter.charts.loginSubtitle") ||
                  "Admin sign-ins over the last 14 days."}
              </p>
            </div>
          </div>

          <Link
            href="/audit"
            className="flex items-center gap-1 text-xs font-semibold text-nx-accent hover:underline"
          >
            <span>{t("tenantCommandCenter.charts.viewAll") || "View all"}</span>
            <ChevronRight className="h-3 w-3 rtl:rotate-180" />
          </Link>
        </div>

        {/* Login Activity Chart */}
        <div className="h-44 w-full pt-1" data-chart-type={chartType}>
          <svg className="h-full w-full overflow-visible" viewBox="0 0 420 190">
            <g className="stroke-nx-line" strokeWidth="1">
              <line x1="30" y1="25" x2="405" y2="25" strokeDasharray="3 3" />
              <line x1="30" y1="70" x2="405" y2="70" strokeDasharray="3 3" />
              <line x1="30" y1="115" x2="405" y2="115" strokeDasharray="3 3" />
              <line x1="30" y1="160" x2="405" y2="160" />
            </g>

            {/* Dynamic Live Series or Showcase Mockup */}
            {(() => {
              const points = livePoints
                ? livePoints.map((pt, i) => {
                    const step = (375 - 45) / Math.max(1, livePoints.length);
                    const x = 45 + i * step;
                    const count = (pt.successCount ?? pt.count ?? 0) + (pt.failedCount || 0);
                    const scaled = Math.round((count / maxCount) * 110);
                    const barHeight = Math.max(6, scaled);
                    return {
                      key: pt.date || String(i),
                      x,
                      lineY: 160 - scaled,
                      barY: 160 - barHeight,
                      barHeight,
                      label: `${pt.date}: ${count} logins`,
                    };
                  })
                : [32, 54, 40, 78, 92, 60, 68, 98].map((height, i) => ({
                    key: `showcase-${i}`,
                    x: 48 + i * 44,
                    lineY: 160 - height,
                    barY: 160 - height,
                    barHeight: height,
                    label: "",
                  }));

              if (chartType === "line" || chartType === "area") {
                const coords = points.map((p) => `${p.x + 9},${p.lineY}`).join(" ");
                const firstX = points[0]?.x + 9;
                const lastX = points[points.length - 1]?.x + 9;
                const areaPoints = `${firstX},160 ${coords} ${lastX},160`;
                return (
                  <g>
                    {chartType === "area" && (
                      <polygon
                        points={areaPoints}
                        style={{ fill: "color-mix(in oklch, var(--success) 18%, transparent)" }}
                      />
                    )}
                    <polyline
                      fill="none"
                      stroke="var(--success)"
                      strokeWidth="2.4"
                      points={coords}
                    />
                    {points.map((p) => (
                      <circle
                        key={p.key}
                        cx={p.x + 9}
                        cy={p.lineY}
                        r="3.5"
                        className="fill-success"
                      >
                        {p.label ? <title>{p.label}</title> : null}
                      </circle>
                    ))}
                  </g>
                );
              }

              return (
                <g className="fill-success transition-opacity hover:opacity-85">
                  {points.map((p) => (
                    <rect
                      key={p.key}
                      x={p.x}
                      y={p.barY}
                      width={livePoints ? 16 : 18}
                      height={p.barHeight}
                      rx={3}
                    >
                      {p.label ? <title>{p.label}</title> : null}
                    </rect>
                  ))}
                </g>
              );
            })()}
          </svg>
        </div>
      </Card>
    </div>
  );
}
