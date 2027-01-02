"use client";

import * as React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  EyeOff,
  Info,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { cn } from "@core/common/utils";
import { Badge } from "@core/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@core/ui/card";
import { Skeleton } from "@core/ui/skeleton";
import { ScripeRadialGauge, type ScripeRadialGaugeTone } from "@core/ui/chart";

export type SecurityPostureGrade = "strong" | "good" | "fair" | "weak";
export type SecurityCheckStatus = "pass" | "warn" | "fail" | "restricted" | "info";

export interface SecurityPostureCheckItem {
  readonly id: string;
  readonly label: React.ReactNode;
  readonly status: SecurityCheckStatus;
  readonly detail?: React.ReactNode;
  readonly pointsLabel?: React.ReactNode;
}

export interface SecurityPostureRecommendation {
  readonly id: string;
  readonly label: React.ReactNode;
  readonly severity?: "high" | "medium" | "low";
  /** Localized badge text for `severity` (falls back to `severity` when omitted). */
  readonly severityLabel?: React.ReactNode;
  readonly actionLabel?: string;
  readonly onAction?: () => void;
}

export interface SecurityPostureCardProps {
  readonly title: React.ReactNode;
  readonly score: number | null;
  readonly maxScore?: number;
  readonly grade?: SecurityPostureGrade;
  readonly gradeLabel?: React.ReactNode;
  readonly gaugeAriaLabel: string;
  /** Visual score presentation: ECharts radial arc (default), hairline progress bar, or segmented meter. */
  readonly visual?: "gauge" | "bar" | "segments";
  readonly checks: readonly SecurityPostureCheckItem[];
  readonly recommendations?: readonly SecurityPostureRecommendation[];
  readonly recommendationsTitle?: React.ReactNode;
  /** Optional eyebrow pill rendered above the title inside the unified posture card. */
  readonly eyebrow?: React.ReactNode;
  /** Optional footer slot (e.g. security documentation link) rendered inside the unified card. */
  readonly footer?: React.ReactNode;
  /** Compact density for wizard side rails so left and right columns align cleanly. */
  readonly compact?: boolean;
  /** Optional toggle label to collapse/expand check rows (used when `collapsibleFactors` is enabled). */
  readonly collapsibleFactors?: boolean;
  readonly toggleFactorsLabel?: string;
  readonly isLoading?: boolean;
  readonly className?: string;
  readonly testId?: string;
}

const GRADE_TO_GAUGE_TONE: Record<SecurityPostureGrade, ScripeRadialGaugeTone> = {
  strong: "success",
  good: "accent",
  fair: "warning",
  weak: "danger",
};

const GRADE_TO_BADGE_VARIANT: Record<
  SecurityPostureGrade,
  "success" | "accent" | "warning" | "danger"
> = {
  strong: "success",
  good: "accent",
  fair: "warning",
  weak: "danger",
};

const CHECK_ICON: Record<SecurityCheckStatus, { Icon: typeof CheckCircle2; className: string }> = {
  pass: { Icon: CheckCircle2, className: "text-emerald-600 dark:text-emerald-400" },
  warn: { Icon: AlertTriangle, className: "text-amber-500 dark:text-amber-400" },
  fail: { Icon: XCircle, className: "text-rose-600 dark:text-rose-400" },
  restricted: { Icon: EyeOff, className: "text-nx-ink-3" },
  info: { Icon: Info, className: "text-sky-600 dark:text-sky-400" },
};

const REC_BADGE: Record<"high" | "medium" | "low", "danger" | "warning" | "info"> = {
  high: "danger",
  medium: "warning",
  low: "info",
};

const GRADE_TO_BAR_CLASS: Record<SecurityPostureGrade, string> = {
  strong: "bg-emerald-500 dark:bg-emerald-400",
  good: "bg-[color:color-mix(in_srgb,var(--nx-accent-fill)_82%,var(--nx-accent))] dark:bg-nx-accent-fill",
  fair: "bg-amber-500 dark:bg-amber-400",
  weak: "bg-rose-500 dark:bg-rose-400",
};

/**
 * Fully prop-driven security/readiness posture card pairing an ECharts radial
 * gauge (or compact bar/segments meter) with deterministic control checklist rows
 * (pass / warn / fail / restricted / info) and optional actionable recommendations.
 * Never fabricates or hardcodes security scores.
 */
export function SecurityPostureCard({
  title,
  score,
  maxScore = 100,
  grade,
  gradeLabel,
  gaugeAriaLabel,
  visual = "gauge",
  checks,
  recommendations,
  recommendationsTitle,
  eyebrow,
  footer,
  compact = false,
  collapsibleFactors = false,
  toggleFactorsLabel,
  isLoading = false,
  className,
  testId,
}: SecurityPostureCardProps) {
  const [checksOpen, setChecksOpen] = React.useState(!collapsibleFactors);
  if (isLoading) {
    return (
      <Card data-testid={testId ? `${testId}-loading` : undefined} className={className}>
        <CardHeader className="pb-3">
          <Skeleton shape="text" className="h-4 w-36" />
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex justify-center">
            <Skeleton shape="circle" className="h-32 w-32" />
          </div>
          <div className="space-y-2.5">
            {Array.from({ length: 4 }, (_, idx) => (
              <Skeleton key={idx} shape="text" className="h-5 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  const gaugeTone: ScripeRadialGaugeTone = grade ? GRADE_TO_GAUGE_TONE[grade] : "accent";
  const HeaderIcon = grade === "weak" || grade === "fair" ? ShieldAlert : ShieldCheck;

  return (
    <Card data-testid={testId} className={className}>
      <CardHeader className={cn("space-y-1.5", compact ? "px-4 pb-2 pt-4" : "pb-2")}>
        {eyebrow && (
          <div className="inline-flex w-fit items-center rounded-md border border-[color:color-mix(in_srgb,var(--nx-line)_70%,transparent)] bg-[color:color-mix(in_srgb,var(--nx-raised)_70%,var(--nx-surface))] px-2 py-0.5 text-xs font-medium tracking-normal rtl:tracking-normal text-nx-ink-2">
            {eyebrow}
          </div>
        )}
        <div className="flex flex-row items-center justify-between gap-2">
          <CardTitle className="flex min-w-0 items-center gap-2 text-sm font-semibold text-nx-ink">
            <HeaderIcon
              className="h-4 w-4 shrink-0 text-nx-ink-2"
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <span className="truncate">{title}</span>
          </CardTitle>
          {grade && gradeLabel && (
            <Badge variant={GRADE_TO_BADGE_VARIANT[grade]} className="shrink-0">
              {gradeLabel}
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent className={cn(compact ? "space-y-3 px-4 pb-4 pt-0" : "space-y-4")}>
        {visual === "gauge" ? (
          <ScripeRadialGauge
            ariaLabel={gaugeAriaLabel}
            value={score}
            max={maxScore}
            tone={gaugeTone}
            height={140}
            centerValue={score === null ? "—" : String(Math.round(score))}
            centerLabel={
              maxScore !== undefined && score !== null ? (
                <bdi dir="ltr">{`/ ${maxScore}`}</bdi>
              ) : undefined
            }
          />
        ) : (
          <div
            // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- Styled multi-segment/bar posture meter.
            role="meter"
            aria-label={gaugeAriaLabel}
            aria-valuemin={0}
            aria-valuemax={maxScore}
            aria-valuenow={score ?? 0}
            className="space-y-2"
          >
            <div className="flex items-baseline justify-between gap-2">
              <bdi
                dir="ltr"
                className="text-2xl font-semibold leading-none text-nx-ink tabular-nums"
              >
                {score === null ? "—" : Math.round(score)}
              </bdi>
              <bdi dir="ltr" className="text-xs font-medium text-nx-ink-3 tabular-nums">
                {`/ ${maxScore}`}
              </bdi>
            </div>
            {visual === "segments" ? (
              <div className="grid grid-cols-5 gap-1.5" aria-hidden="true">
                {Array.from({ length: 5 }, (_, idx) => {
                  const pct = score !== null && maxScore > 0 ? (score / maxScore) * 100 : 0;
                  const filled = pct >= (idx + 1) * 20 - 10;
                  return (
                    <span
                      key={idx}
                      className={cn(
                        "h-2 rounded-full",
                        filled
                          ? grade
                            ? GRADE_TO_BAR_CLASS[grade]
                            : "bg-nx-accent"
                          : "bg-nx-raised",
                      )}
                    />
                  );
                })}
              </div>
            ) : (
              <div
                className="h-2 w-full overflow-hidden rounded-full bg-nx-raised"
                aria-hidden="true"
              >
                <div
                  className={cn(
                    "h-full w-full origin-left rounded-full transition-transform duration-nx-standard ease-nx-enter rtl:origin-right motion-reduce:transition-none",
                    grade ? GRADE_TO_BAR_CLASS[grade] : "bg-nx-accent dark:bg-nx-accent-fill",
                  )}
                  style={{
                    transform: `scaleX(${
                      score !== null && maxScore > 0
                        ? Math.min(1, Math.max(0, score / maxScore))
                        : 0
                    })`,
                  }}
                />
              </div>
            )}
          </div>
        )}

        {checks.length > 0 && collapsibleFactors && (
          <button
            type="button"
            aria-expanded={checksOpen}
            onClick={() => setChecksOpen((open) => !open)}
            className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-1 py-1 text-xs font-medium text-nx-ink-2 transition-colors duration-nx-micro hover:bg-nx-hover hover:text-nx-ink focus-visible:shadow-nx-focus focus-visible:outline-none"
          >
            <span>{toggleFactorsLabel ?? `${checks.length} checks`}</span>
            <ChevronDown
              className={cn(
                "h-3.5 w-3.5 shrink-0 text-nx-ink-3 transition-transform duration-nx-micro",
                checksOpen && "rotate-180",
              )}
              aria-hidden="true"
            />
          </button>
        )}

        {checks.length > 0 && checksOpen && (
          <ul className="m-0 list-none divide-y divide-[color:color-mix(in_srgb,var(--nx-line)_65%,transparent)] p-0">
            {checks.map((check) => {
              const { Icon, className: iconClass } = CHECK_ICON[check.status];
              return (
                <li
                  key={check.id}
                  data-status={check.status}
                  className="flex items-start justify-between gap-2.5 py-2 first:pt-0 last:pb-0"
                >
                  <div className="flex min-w-0 items-start gap-2">
                    <Icon
                      className={cn("mt-0.5 h-3.5 w-3.5 shrink-0", iconClass)}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-medium leading-snug text-nx-ink">
                        {check.label}
                      </div>
                      {check.detail && (
                        <div className="mt-0.5 text-[11px] leading-snug text-nx-ink-3">
                          {check.detail}
                        </div>
                      )}
                    </div>
                  </div>
                  {check.pointsLabel && (
                    <bdi
                      dir="ltr"
                      className="shrink-0 text-[11px] font-medium text-nx-ink-3 tabular-nums"
                    >
                      {check.pointsLabel}
                    </bdi>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        {recommendations && recommendations.length > 0 && (
          <div className="space-y-2 border-t border-nx-line pt-3">
            {recommendationsTitle && (
              <div className="text-xs font-semibold text-nx-ink">{recommendationsTitle}</div>
            )}
            <ul className="m-0 list-none space-y-2 p-0">
              {recommendations.map((rec) => (
                <li
                  key={rec.id}
                  className="flex items-start justify-between gap-2 rounded-xl border border-[color:color-mix(in_srgb,var(--nx-line)_65%,transparent)] bg-[color:color-mix(in_srgb,var(--nx-raised)_50%,var(--nx-surface))] px-2.5 py-2 text-xs"
                >
                  <div className="min-w-0 space-y-1">
                    {rec.severity && (
                      <Badge variant={REC_BADGE[rec.severity]} className="px-1.5 py-0 text-[11px]">
                        {rec.severityLabel ?? rec.severity}
                      </Badge>
                    )}
                    <p className="leading-snug text-nx-ink-2">{rec.label}</p>
                  </div>
                  {rec.actionLabel && rec.onAction && (
                    <button
                      type="button"
                      onClick={rec.onAction}
                      className="shrink-0 cursor-pointer rounded-nx-sm text-xs font-semibold text-nx-accent hover:underline focus-visible:shadow-nx-focus focus-visible:outline-none"
                    >
                      {rec.actionLabel}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}

        {footer && (
          <div className="border-t border-[color:color-mix(in_srgb,var(--nx-line)_65%,transparent)] pt-3">
            {footer}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
