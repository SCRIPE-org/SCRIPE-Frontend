"use client";

/**
 * SectionState
 *
 * Shared component for consistent loading, error, and empty states across all
 * dashboard sections. Eliminates boilerplate in every section component.
 *
 * The error branch renders ErrorMessage and the empty branch renders
 * EmptyState, both at their compact size — a failed or empty section shows
 * the exact same anatomy as a failed or empty page, just smaller.
 *
 * Wave K, two real defects closed:
 *  • the loaded branch wrapped its children in `aria-live="polite"`, so every
 *    keystroke inside a live chart, table or form nested in a section was
 *    re-announced to screen readers. A live region belongs on the transient
 *    status, not on the content;
 *  • the placeholders pulsed. A placeholder is the ABSENCE of data, and absence
 *    does not breathe — they are static fill steps now, and they carry the
 *    hairline structure of the thing they stand in for so the layout does not
 *    jump when the data lands.
 *
 * @example
 * <SectionState isLoading={isLoading} error={error} onRetry={refetch} isEmpty={data.length === 0}>
 *   <MyChart data={data} />
 * </SectionState>
 */
import { memo, type ReactNode } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { ErrorMessage } from "@core/ui/error-message";
import { EmptyState } from "@core/ui/empty-state";
import { LoadingRegion } from "@core/ui/loading-region";
import { Skeleton } from "@core/ui/skeleton";
import { Button } from "@core/ui/button";
import { InboxIcon, RotateCcw } from "lucide-react";

interface SectionStateProps {
  /** Content to render when loaded and not empty */
  children: ReactNode;
  /** Whether data is currently loading */
  isLoading: boolean;
  /** Background refetch indicator keeping existing content visible */
  isRefetching?: boolean;
  /** Whether access to this section is denied (403 / missing permission) */
  isDenied?: boolean;
  /** Optional custom denied headline overriding the localized default */
  deniedMessage?: string;
  /** Optional custom denied description overriding the localized default */
  deniedDescription?: string;
  /** Error object if the query failed */
  error?: Error | null;
  /** Optional custom error headline overriding the localized default */
  errorMessage?: string;
  /** Callback to retry the failed query */
  onRetry?: () => void;
  /** Whether a retry request is currently in flight */
  isRetrying?: boolean;
  /** Whether the data set is empty (after loading) */
  isEmpty?: boolean;
  /** Marks empty results as filtered out so users can distinguish filtered vs truly empty */
  isFiltered?: boolean;
  /** Optional callback to clear active filters when isEmpty & isFiltered */
  onResetFilters?: () => void;
  /** Override the default empty state message */
  emptyMessage?: string;
  /** Optional description rendered below emptyMessage */
  emptyDescription?: string;
  /** Optional action slot rendered inside the empty state */
  emptyAction?: ReactNode;
  /** Override the default empty state icon */
  emptyIcon?: ReactNode;
  /** Height of the loading skeleton/placeholder (default: 280px) */
  height?: number;
  /** Type of loading skeleton: 'chart' renders a single block, 'rows' renders multiple rows, 'cards' renders a compact grid */
  skeletonType?: "chart" | "rows" | "cards";
  /** Number of skeleton rows (only for 'rows' type, default: 5) */
  skeletonRows?: number;
}

// Fixed, deliberately uneven column heights — a placeholder that reads as data
// rather than as a bar chart of the number 100. Fixed, not random, so the
// placeholder does not reshuffle on every re-render.
const CHART_BARS = ["45%", "72%", "58%", "88%", "40%", "66%", "80%"] as const;

export const SectionState = memo(function SectionState({
  children,
  isLoading,
  isRefetching = false,
  isDenied = false,
  deniedMessage,
  deniedDescription,
  error,
  errorMessage,
  onRetry,
  isRetrying = false,
  isEmpty = false,
  isFiltered = false,
  onResetFilters,
  emptyMessage,
  emptyDescription,
  emptyAction,
  emptyIcon,
  height = 280,
  skeletonType = "chart",
  skeletonRows = 5,
}: SectionStateProps) {
  const { t } = useI18n();
  const tr = (key: string, defaultValue: string) => {
    const resolved = t(key, { defaultValue });
    return resolved === key ? defaultValue : resolved;
  };

  // ── Loading ─────────────────────────────────────────────────────
  if (isLoading) {
    if (skeletonType === "rows") {
      return (
        <LoadingRegion loading label={t("common.loading")} className="space-y-2">
          {Array.from({ length: skeletonRows }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </LoadingRegion>
      );
    }

    if (skeletonType === "cards") {
      return (
        <LoadingRegion
          loading
          label={t("common.loading")}
          className="grid grid-cols-2 gap-4 md:grid-cols-4"
        >
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="rounded-nx-lg border border-nx-line bg-nx-surface p-4">
              {/* Mirrors StatCard's anatomy — 12px label, 28px figure — so the
                  grid does not resettle when the real figures arrive. */}
              <Skeleton shape="text" className="h-3 w-20" />
              <Skeleton className="mt-3 h-7 w-16" />
            </div>
          ))}
        </LoadingRegion>
      );
    }

    // 'chart' renders a framed plot with a ruled baseline and static columns.
    return (
      <LoadingRegion
        loading
        label={t("common.loading")}
        className="flex w-full flex-col justify-end rounded-nx-lg border border-nx-line bg-nx-surface p-4"
      >
        <div
          aria-hidden="true"
          className="flex flex-1 items-end gap-2 border-b border-nx-line pb-0"
          style={{ height }}
        >
          {CHART_BARS.map((h, i) => (
            <Skeleton
              key={i}
              className="w-full rounded-b-none rounded-t-nx-sm"
              style={{ height: h }}
            />
          ))}
        </div>
      </LoadingRegion>
    );
  }

  // ── Denied — aligned with QueryUiStateFrame denied anatomy ──────
  if (isDenied) {
    return (
      <div className="flex flex-col justify-center" style={{ minHeight: height }}>
        <EmptyState
          size="sm"
          bare
          variant="error"
          title={deniedMessage ?? tr("notAuthorized.title", "Access Denied")}
          description={
            deniedDescription ??
            tr(
              "notAuthorized.accessDeniedMessage",
              "You don't have the required permissions to view this page.",
            )
          }
        />
      </div>
    );
  }

  // ── Error — the shared error anatomy, compact ───────────────────
  if (error) {
    return (
      <div className="flex flex-col justify-center" style={{ minHeight: height }}>
        <ErrorMessage
          size="sm"
          message={errorMessage ?? tr("common.error", "An error occurred")}
          onRetry={onRetry}
          isRetrying={isRetrying}
        />
      </div>
    );
  }

  // ── Empty / Filtered — differentiated empty/filtered anatomy ────
  if (isEmpty) {
    const resolvedEmptyAction =
      emptyAction ??
      (isFiltered && onResetFilters ? (
        <Button type="button" variant="outline" size="sm" onClick={onResetFilters}>
          <RotateCcw className="me-1.5 h-3.5 w-3.5" aria-hidden="true" />
          {tr("common.reset", "Reset")}
        </Button>
      ) : undefined);

    return (
      <div className="flex flex-col justify-center" style={{ minHeight: height }}>
        <EmptyState
          size="sm"
          bare
          variant={isFiltered ? "filtered" : "empty"}
          icon={emptyIcon ? undefined : isFiltered ? undefined : InboxIcon}
          iconNode={emptyIcon}
          title={emptyMessage ?? tr("common.noData", "No data available")}
          description={emptyDescription}
          action={resolvedEmptyAction}
        />
      </div>
    );
  }

  // ── Content ─────────────────────────────────────────────────────
  return (
    <LoadingRegion loading={false} refreshing={isRefetching}>
      {children}
    </LoadingRegion>
  );
});
