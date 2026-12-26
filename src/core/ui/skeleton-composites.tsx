"use client";

import * as React from "react";
import { cn } from "@core/common/utils";
import { Card, CardContent } from "@core/ui/card";
import { Skeleton } from "@core/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@core/ui/table";

const KPI_GRID_COLS: Record<2 | 3 | 4 | 5, string> = {
  2: "grid-cols-1 sm:grid-cols-2",
  3: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
  4: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4",
  5: "grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5",
};

const KPI_WIDTHS = ["w-16", "w-20", "w-14", "w-24", "w-18"] as const;

export interface KpiRowSkeletonProps {
  /** Number of KPI cards / compact segments to render. Defaults to `4`. */
  count?: number;
  /** Responsive column count when rendering standard StatCard layout. */
  columns?: 2 | 3 | 4 | 5;
  /** Matches `KpiCompactStrip` horizontal bar geometry when true. */
  compact?: boolean;
  className?: string;
}

/** Structural skeleton matching `StatGrid` and `KpiCompactStrip` anatomy (`0` fabricated `"0"` figures). */
export function KpiRowSkeleton({
  count = 4,
  columns = 4,
  compact = false,
  className,
}: KpiRowSkeletonProps) {
  const safeCount = Math.max(1, count);

  if (compact) {
    return (
      <div
        aria-hidden="true"
        data-testid="kpi-row-skeleton"
        className={cn(
          "overflow-hidden rounded-nx-md border border-nx-line bg-nx-surface",
          className,
        )}
      >
        <div
          className={cn(
            "grid grid-cols-2 divide-x divide-y divide-nx-line sm:grid-cols-3 lg:divide-y-0",
            safeCount <= 4 ? "lg:grid-cols-4" : "lg:grid-cols-5",
          )}
        >
          {Array.from({ length: safeCount }, (_, index) => (
            <div key={index} className="flex items-center justify-between gap-3 px-3 py-2 md:px-4">
              <Skeleton shape="text" className="h-3.5 w-20" />
              <Skeleton
                shape="title"
                className={cn("h-5", KPI_WIDTHS[index % KPI_WIDTHS.length])}
              />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      data-testid="kpi-row-skeleton"
      className={cn("grid items-stretch gap-3.5", KPI_GRID_COLS[columns], className)}
    >
      {Array.from({ length: safeCount }, (_, index) => (
        <Card key={index} className="h-full border-nx-line bg-nx-surface">
          <CardContent className="flex items-start gap-4 p-4">
            <div className="min-w-0 flex-1 space-y-2.5">
              <Skeleton shape="text" className="h-3 w-24" />
              <Skeleton
                shape="title"
                className={cn("h-7", KPI_WIDTHS[index % KPI_WIDTHS.length])}
              />
            </div>
            <Skeleton shape="block" className="h-10 w-10 shrink-0 rounded-nx-md" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export interface TableSkeletonProps {
  /** Number of visible data columns. Defaults to `5`. */
  columns?: number;
  /** Optional column header labels to preserve exact header text while body rows load. */
  columnHeaders?: readonly string[];
  /** Number of body skeleton rows. Defaults to `5`. */
  rows?: number;
  hasSelection?: boolean;
  hasActions?: boolean;
  density?: "compact" | "default";
  className?: string;
}

const CELL_WIDTHS = ["w-28", "w-36", "w-24", "w-20", "w-32", "w-16"] as const;

/** Structural table skeleton wrapped inside a real `@core/ui/table` frame. */
export function TableSkeleton({
  columns = 5,
  columnHeaders,
  rows = 5,
  hasSelection = false,
  hasActions = true,
  density = "default",
  className,
}: TableSkeletonProps) {
  const colCount = Math.max(1, columnHeaders?.length ?? columns);
  const rowCount = Math.max(1, rows);
  const cellClass = density === "compact" ? "py-2 px-3" : "py-3 px-4";

  return (
    <div
      aria-hidden="true"
      data-testid="table-skeleton"
      className={cn("overflow-hidden rounded-nx-lg border border-nx-line bg-nx-surface", className)}
    >
      <Table>
        <TableHeader className="border-b border-nx-line bg-nx-surface">
          <TableRow className="border-b border-nx-line transition-none hover:bg-nx-surface">
            {hasSelection && (
              <TableHead className={cn("w-12 text-center", cellClass)}>
                <Skeleton shape="block" className="mx-auto size-4 rounded-nx-sm" />
              </TableHead>
            )}
            {Array.from({ length: colCount }, (_, colIdx) => (
              <TableHead key={colIdx} className={cellClass}>
                {columnHeaders?.[colIdx] ? (
                  <span className="text-[13px] font-medium text-nx-ink-2">
                    {columnHeaders[colIdx]}
                  </span>
                ) : (
                  <Skeleton
                    shape="text"
                    className={cn("h-3.5", CELL_WIDTHS[colIdx % CELL_WIDTHS.length])}
                  />
                )}
              </TableHead>
            ))}
            {hasActions && (
              <TableHead className={cn("w-16 text-end", cellClass)}>
                <Skeleton shape="text" className="ms-auto h-3.5 w-12" />
              </TableHead>
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {Array.from({ length: rowCount }, (_, rowIdx) => (
            <TableRow key={rowIdx} className="transition-none hover:bg-transparent">
              {hasSelection && (
                <TableCell className={cn("w-12 text-center", cellClass)}>
                  <Skeleton shape="block" className="mx-auto size-4 rounded-nx-sm" />
                </TableCell>
              )}
              {Array.from({ length: colCount }, (_, colIdx) => (
                <TableCell key={colIdx} className={cellClass}>
                  <Skeleton
                    shape="text"
                    className={cn(
                      "max-w-[180px]",
                      CELL_WIDTHS[(rowIdx + colIdx) % CELL_WIDTHS.length],
                    )}
                  />
                </TableCell>
              ))}
              {hasActions && (
                <TableCell className={cn("w-16 text-end", cellClass)}>
                  <Skeleton shape="block" className="ms-auto h-7 w-7 rounded-nx-md" />
                </TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export interface KanbanSkeletonProps {
  /** Optional known stage columns (labels render without fake `0` counts or empty drop prompts). */
  stages?: ReadonlyArray<{ stageKey: string; label?: string }>;
  columns?: number;
  cardsPerColumn?: number;
  className?: string;
}

/** Structural Kanban skeleton — never renders premature `0` counts or `"Drop here"` empty stages. */
export function KanbanSkeleton({
  stages,
  columns = 4,
  cardsPerColumn = 3,
  className,
}: KanbanSkeletonProps) {
  const columnItems =
    stages && stages.length > 0
      ? stages
      : Array.from({ length: Math.max(1, columns) }, (_, i) => ({
          stageKey: `stage-${i}`,
          label: undefined,
        }));

  return (
    <div
      aria-hidden="true"
      data-testid="kanban-skeleton"
      className={cn("flex items-stretch gap-3 overflow-x-auto pb-2 pt-1 min-h-[260px]", className)}
    >
      {columnItems.map((col) => (
        <div
          key={col.stageKey}
          className="flex min-w-[272px] flex-1 flex-col gap-2.5 rounded-nx-lg border border-nx-line bg-nx-surface p-3"
        >
          <div className="flex items-center justify-between gap-2 border-b border-nx-line pb-2.5">
            {col.label ? (
              <span className="truncate text-xs font-semibold text-nx-ink">{col.label}</span>
            ) : (
              <Skeleton shape="text" className="h-4 w-28" />
            )}
            <Skeleton shape="chip" className="h-5 w-10" />
          </div>
          <div className="flex flex-col gap-2.5">
            {Array.from({ length: Math.max(1, cardsPerColumn) }, (_, cardIdx) => (
              <div
                key={cardIdx}
                className="space-y-2.5 rounded-nx-md border border-nx-line bg-nx-raised p-3"
              >
                <Skeleton shape="text" className={cardIdx % 2 === 0 ? "w-4/5" : "w-3/5"} />
                <Skeleton shape="text" className="h-3 w-1/2" />
                <div className="flex items-center justify-between pt-1">
                  <Skeleton shape="chip" className="h-5 w-14" />
                  <Skeleton shape="circle" className="h-6 w-6" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export interface CardGridSkeletonProps {
  count?: number;
  className?: string;
}

/** Structural card grid skeleton matching `CrudCardGridSection` and catalog grids. */
export function CardGridSkeleton({ count = 6, className }: CardGridSkeletonProps) {
  return (
    <div
      aria-hidden="true"
      data-testid="card-grid-skeleton"
      className={cn("grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3", className)}
    >
      {Array.from({ length: Math.max(1, count) }, (_, idx) => (
        <Card key={idx} className="space-y-3 rounded-nx-lg border border-nx-line bg-nx-surface p-5">
          <div className="flex items-center justify-between gap-2">
            <Skeleton shape="title" className="h-5 w-3/4" />
            <Skeleton shape="chip" className="h-5 w-12" />
          </div>
          <Skeleton shape="text" lines={2} />
          <div className="flex justify-end gap-2 border-t border-nx-line pt-3">
            <Skeleton shape="control" className="h-7 w-16 rounded-nx-md" />
          </div>
        </Card>
      ))}
    </div>
  );
}

export interface CalendarSkeletonProps {
  layout?: "agenda-cards" | "month-grid";
  className?: string;
}

/** Structural calendar skeleton matching `CrudCalendarSection` month-grid and agenda-card layouts. */
export function CalendarSkeleton({ layout = "agenda-cards", className }: CalendarSkeletonProps) {
  if (layout === "month-grid") {
    return (
      <div
        aria-hidden="true"
        data-testid="calendar-skeleton"
        className={cn("space-y-3", className)}
      >
        <div className="flex items-center justify-between rounded-nx-lg border border-nx-line bg-nx-surface px-4 py-3">
          <Skeleton shape="title" className="h-5 w-36" />
          <div className="flex items-center gap-1.5">
            <Skeleton shape="control" className="h-8 w-8" />
            <Skeleton shape="control" className="h-8 w-16" />
            <Skeleton shape="control" className="h-8 w-8" />
          </div>
        </div>
        <div className="hidden overflow-hidden rounded-nx-lg border border-nx-line bg-nx-surface md:block">
          <div className="grid grid-cols-7 border-b border-nx-line bg-nx-raised">
            {Array.from({ length: 7 }, (_, i) => (
              <div key={i} className="border-e border-nx-line px-2 py-2 last:border-e-0">
                <Skeleton shape="text" className="mx-auto h-3.5 w-10" />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {Array.from({ length: 28 }, (_, i) => (
              <div
                key={i}
                className="min-h-[96px] space-y-2 border-b border-e border-nx-line p-2 [&:nth-child(7n)]:border-e-0"
              >
                <Skeleton shape="text" className="h-4 w-6" />
                {i % 3 === 0 && <Skeleton shape="chip" className="h-4 w-full rounded-nx-sm" />}
              </div>
            ))}
          </div>
        </div>
        <div className="space-y-3 md:hidden">
          {Array.from({ length: 3 }, (_, i) => (
            <Card
              key={i}
              className="space-y-2.5 rounded-nx-lg border border-nx-line bg-nx-surface p-4"
            >
              <Skeleton shape="title" className="h-4 w-28" />
              <Skeleton shape="text" lines={2} />
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      data-testid="calendar-skeleton"
      className={cn("grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3", className)}
    >
      {Array.from({ length: 6 }, (_, i) => (
        <Card key={i} className="space-y-3 rounded-nx-lg border border-nx-line bg-nx-surface p-4">
          <div className="flex items-center justify-between border-b border-nx-line pb-2">
            <Skeleton shape="text" className="h-4 w-28" />
            <Skeleton shape="chip" className="h-5 w-14" />
          </div>
          <Skeleton shape="text" lines={3} />
        </Card>
      ))}
    </div>
  );
}

export interface SplitPaneSkeletonProps {
  rows?: number;
  detailFields?: number;
  className?: string;
}

/** Structural split-pane skeleton matching `CrudSplitPaneSection` `5 / 7` layout. */
export function SplitPaneSkeleton({
  rows = 5,
  detailFields = 6,
  className,
}: SplitPaneSkeletonProps) {
  return (
    <div
      aria-hidden="true"
      data-testid="split-pane-skeleton"
      className={cn("grid grid-cols-1 gap-4 lg:grid-cols-12", className)}
    >
      <div className="space-y-2 rounded-nx-lg border border-nx-line bg-nx-surface p-3 lg:col-span-5">
        {Array.from({ length: Math.max(1, rows) }, (_, i) => (
          <div key={i} className="space-y-1.5 rounded-nx-md border border-nx-line bg-nx-raised p-3">
            <Skeleton shape="text" className="w-40" />
            <Skeleton shape="text" className="h-3 w-24" />
          </div>
        ))}
      </div>
      <div className="space-y-4 rounded-nx-lg border border-nx-line bg-nx-surface p-4 lg:col-span-7">
        <div className="flex items-center justify-between border-b border-nx-line pb-3">
          <Skeleton shape="title" className="h-5 w-48" />
          <Skeleton shape="control" className="h-8 w-24 rounded-nx-md" />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {Array.from({ length: Math.max(1, detailFields) }, (_, i) => (
            <div
              key={i}
              className="space-y-1.5 rounded-nx-md border border-nx-line bg-nx-raised p-2.5"
            >
              <Skeleton shape="text" className="h-3 w-20" />
              <Skeleton shape="text" className="w-32" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export interface FormSkeletonProps {
  fields?: number;
  columns?: 1 | 2;
  showActions?: boolean;
  className?: string;
}

/** Structural form skeleton for create/edit/settings dialogs and form pages. */
export function FormSkeleton({
  fields = 4,
  columns = 1,
  showActions = true,
  className,
}: FormSkeletonProps) {
  return (
    <div aria-hidden="true" data-testid="form-skeleton" className={cn("space-y-4", className)}>
      <div
        className={cn("grid gap-4", columns === 2 ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1")}
      >
        {Array.from({ length: Math.max(1, fields) }, (_, i) => (
          <div key={i} className="space-y-1.5">
            <Skeleton shape="text" className="h-3.5 w-28" />
            <Skeleton shape="control" className="w-full" />
          </div>
        ))}
      </div>
      {showActions && (
        <div className="flex justify-end gap-2 border-t border-nx-line pt-4">
          <Skeleton shape="control" className="h-9 w-24" />
          <Skeleton shape="control" className="h-9 w-28" />
        </div>
      )}
    </div>
  );
}

export interface DetailPageSkeletonProps {
  kpiCount?: number;
  rows?: number;
  showSidePanel?: boolean;
  className?: string;
}

/** Structural detail view skeleton (header + KPI strip + 2/1 detail cards). */
export function DetailPageSkeleton({
  kpiCount = 4,
  rows = 5,
  showSidePanel = true,
  className,
}: DetailPageSkeletonProps) {
  return (
    <div
      aria-hidden="true"
      data-testid="detail-page-skeleton"
      className={cn("flex flex-col gap-6", className)}
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-nx-line pb-4">
        <div className="space-y-2">
          <Skeleton shape="text" className="w-32" />
          <Skeleton shape="title" className="h-7 w-64" />
          <Skeleton shape="text" className="w-48" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton shape="control" className="h-9 w-24" />
          <Skeleton shape="control" className="h-9 w-28" />
        </div>
      </div>

      {kpiCount > 0 && (
        <KpiRowSkeleton
          count={kpiCount}
          columns={kpiCount <= 2 ? 2 : kpiCount === 3 ? 3 : kpiCount >= 5 ? 5 : 4}
        />
      )}

      <div className={cn("grid grid-cols-1 gap-4", showSidePanel && "lg:grid-cols-3")}>
        <Card className={cn("border-nx-line bg-nx-surface", showSidePanel && "lg:col-span-2")}>
          <CardContent className="space-y-3 pt-6">
            <Skeleton shape="title" className="h-5 w-40" />
            {Array.from({ length: Math.max(1, rows) }, (_, i) => (
              <div
                key={i}
                className="flex items-center justify-between gap-3 rounded-nx-md border border-nx-line bg-nx-raised px-3 py-2.5"
              >
                <Skeleton shape="text" className="w-1/3" />
                <Skeleton shape="text" className="w-1/2" />
              </div>
            ))}
          </CardContent>
        </Card>
        {showSidePanel && (
          <Card className="border-nx-line bg-nx-surface">
            <CardContent className="space-y-3 pt-6">
              <Skeleton shape="title" className="h-5 w-32" />
              {Array.from({ length: Math.max(1, rows - 1) }, (_, i) => (
                <div
                  key={i}
                  className="space-y-1.5 rounded-nx-md border border-nx-line bg-nx-raised p-3"
                >
                  <Skeleton shape="text" className="h-3 w-20" />
                  <Skeleton shape="text" className="w-full" />
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

export interface HubSkeletonProps {
  tileCount?: number;
  showRecent?: boolean;
  className?: string;
}

/** Structural Workspace Hub launchpad skeleton matching `/hub` squircle grid. */
export function HubSkeleton({ tileCount = 6, showRecent = true, className }: HubSkeletonProps) {
  return (
    <div
      aria-hidden="true"
      data-testid="hub-skeleton"
      className={cn("mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-6", className)}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <Skeleton shape="title" className="h-7 w-56" />
          <Skeleton shape="text" className="w-80 max-w-full" />
        </div>
        <Skeleton shape="control" className="w-full sm:w-64" />
      </div>

      {showRecent && (
        <div className="space-y-2.5">
          <Skeleton shape="text" className="h-3.5 w-32" />
          <div className="flex flex-wrap gap-2">
            <Skeleton shape="control" className="h-9 w-40" />
            <Skeleton shape="control" className="h-9 w-44" />
            <Skeleton shape="control" className="h-9 w-36" />
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {Array.from({ length: Math.max(1, tileCount) }, (_, i) => (
          <Card
            key={i}
            className="flex flex-col items-center gap-3 rounded-nx-lg border border-nx-line bg-nx-surface p-5"
          >
            <Skeleton shape="block" className="h-14 w-14 rounded-nx-lg" />
            <Skeleton shape="text" className="w-24" />
          </Card>
        ))}
      </div>
    </div>
  );
}

export interface ShellBootstrapSkeletonProps {
  /** Selects full dual-rail app frame or compact rail/panel bootstrap skeleton. */
  variant?: "app" | "rail" | "panel" | "card";
  fullViewport?: boolean;
  className?: string;
}

/** Structural bootstrap skeleton matching SCRIPE dual-rail shell chrome, rails, and settings stages. */
export function ShellBootstrapSkeleton({
  variant = "app",
  fullViewport = false,
  className,
}: ShellBootstrapSkeletonProps) {
  if (variant === "rail") {
    return (
      <div
        aria-hidden="true"
        data-testid="shell-bootstrap-skeleton"
        className={cn("space-y-1.5 p-2", className)}
      >
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} shape="control" className="h-9 w-full" />
        ))}
      </div>
    );
  }

  if (variant === "panel") {
    return (
      <div
        aria-hidden="true"
        data-testid="shell-bootstrap-skeleton"
        className={cn("space-y-3 p-3", className)}
      >
        <Skeleton shape="title" className="h-5 w-40" />
        <Skeleton shape="text" lines={3} />
        <Skeleton shape="control" className="w-full" />
      </div>
    );
  }

  if (variant === "card") {
    return (
      <Card
        aria-hidden="true"
        data-testid="shell-bootstrap-skeleton"
        className={cn("border-nx-line bg-nx-surface p-5", className)}
      >
        <div className="space-y-3">
          <Skeleton shape="title" className="h-5 w-44" />
          <Skeleton shape="text" lines={3} />
        </div>
      </Card>
    );
  }

  return (
    <div
      aria-hidden="true"
      data-testid="shell-bootstrap-skeleton"
      data-shell-host="adaptive"
      className={cn(
        "flex w-full min-w-0 flex-1 flex-col overflow-hidden bg-[#203824] dark:bg-[#000000]",
        fullViewport ? "min-h-[100dvh]" : "min-h-0",
        className,
      )}
    >
      {/* Topbar: Dark charcoal start identity block + surface controls bar */}
      <div className="flex h-14 shrink-0 items-stretch">
        <div
          data-nav-chrome="dark"
          data-testid="shell-bootstrap-brand-zone"
          className="flex w-48 shrink-0 items-center gap-2.5 bg-[var(--nx-surface,#203824)] px-3.5 dark:bg-[var(--nx-surface,#000000)] sm:w-64 lg:w-[320px]"
        >
          <Skeleton shape="block" className="h-8 w-8 shrink-0 rounded-lg" />
          <Skeleton shape="text" className="h-4 w-20" />
          <Skeleton shape="control" className="ms-auto hidden h-9 w-32 rounded-[10px] sm:block" />
        </div>

        <div className="flex min-w-0 flex-1 items-center justify-between gap-2 rounded-es-[14px] border-b border-nx-line bg-nx-surface px-3 sm:px-5">
          <div className="flex items-center gap-2.5">
            <Skeleton shape="control" className="hidden h-9 w-32 sm:block" />
            <Skeleton shape="control" className="h-9 w-28 sm:w-44" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton shape="control" className="hidden h-9 w-9 sm:block" />
            <Skeleton shape="control" className="hidden h-9 w-9 sm:block" />
            <Skeleton shape="circle" className="h-9 w-9" />
          </div>
        </div>
      </div>

      {/* Body: Single Adaptive charcoal sidebar + rounded corner canvas */}
      <div className="flex min-h-0 flex-1">
        <aside
          data-nav-chrome="dark"
          data-testid="shell-bootstrap-sidebar"
          className="hidden w-16 shrink-0 flex-col bg-[var(--nx-surface,#203824)] p-3 dark:bg-[var(--nx-surface,#000000)] md:flex xl:w-[260px]"
        >
          <div className="flex items-center gap-2.5 pb-4 xl:px-1.5">
            <Skeleton shape="block" className="h-10 w-10 shrink-0 rounded-[10px]" />
            <div className="hidden min-w-0 flex-1 flex-col gap-1.5 xl:flex">
              <Skeleton shape="title" className="h-4 w-28" />
              <Skeleton shape="text" className="h-3 w-16" />
            </div>
          </div>

          <div className="flex flex-col items-center gap-2 xl:hidden">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} shape="block" className="h-10 w-11 rounded-[9px]" />
            ))}
          </div>

          <div className="hidden flex-col gap-1.5 xl:flex">
            <Skeleton shape="text" className="my-2 ms-2 h-3 w-20" />
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="flex h-10 items-center gap-3 px-2.5">
                <Skeleton shape="block" className="h-4 w-4 shrink-0 rounded-sm" />
                <Skeleton
                  shape="text"
                  className={cn("h-3.5", i % 3 === 0 ? "w-4/5" : i % 3 === 1 ? "w-3/5" : "w-3/4")}
                />
              </div>
            ))}
          </div>

          <div className="mt-auto pt-3">
            <Skeleton shape="block" className="hidden h-14 w-full rounded-[11px] xl:block" />
            <Skeleton shape="block" className="mx-auto h-9 w-9 rounded-lg xl:hidden" />
          </div>
        </aside>

        <div className="min-h-0 min-w-0 flex-1 overflow-auto rounded-ss-2xl bg-nx-ground p-4 sm:p-6">
          <div className="mb-3 flex min-h-[26px] items-center gap-2">
            <Skeleton shape="block" className="h-4 w-4 rounded-[4px]" />
            <Skeleton shape="text" className="h-3.5 w-20" />
            <Skeleton shape="text" className="h-3.5 w-28" />
          </div>
          <DetailPageSkeleton kpiCount={4} rows={5} showSidePanel={false} />
        </div>
      </div>
    </div>
  );
}

const CHART_BAR_HEIGHTS = ["h-20", "h-32", "h-24", "h-40", "h-28", "h-36", "h-24", "h-32"] as const;

export interface ChartCardSkeletonProps {
  height?: number;
  showLegend?: boolean;
  showHeaderAction?: boolean;
  variant?: "area" | "donut" | "bar";
  /** Renders only the borderless plot/donut silhouette without outer `<Card>` chrome or header bars. */
  bare?: boolean;
  className?: string;
}

/** Structural chart card skeleton matching analytics area, bar, and donut cards (`0` fabricated figures). */
export function ChartCardSkeleton({
  height = 260,
  showLegend = true,
  showHeaderAction = true,
  variant = "area",
  bare = false,
  className,
}: ChartCardSkeletonProps) {
  const plotContent =
    variant === "donut" ? (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 sm:flex-row sm:justify-between">
        <Skeleton
          shape="circle"
          className={cn("shrink-0", bare ? "h-[126px] w-[126px]" : "h-44 w-44")}
        />
        <div className="w-full min-w-0 flex-1 space-y-2.5 sm:min-w-[140px]">
          {Array.from({ length: 3 }, (_, idx) => (
            <div key={idx} className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Skeleton shape="circle" className="h-2.5 w-2.5 shrink-0" />
                <Skeleton shape="text" className="h-3 w-24" />
              </div>
              <Skeleton shape="text" className="h-3 w-10" />
            </div>
          ))}
        </div>
      </div>
    ) : (
      <div className="flex flex-1 items-end justify-between gap-2 border-b border-nx-line pb-2">
        {CHART_BAR_HEIGHTS.map((barClass, idx) => (
          <Skeleton
            key={idx}
            shape="block"
            className={cn(
              "flex-1 rounded-b-none rounded-t-nx-sm",
              variant === "area" && idx % 2 === 0 ? "h-28" : barClass,
            )}
          />
        ))}
      </div>
    );

  if (bare) {
    return (
      <div
        aria-hidden="true"
        data-testid="chart-card-skeleton"
        style={{ minHeight: height }}
        className={cn("flex w-full flex-col justify-center", className)}
      >
        {plotContent}
      </div>
    );
  }

  return (
    <Card
      aria-hidden="true"
      data-testid="chart-card-skeleton"
      className={cn("border-nx-line bg-nx-surface p-5", className)}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1.5">
          <Skeleton shape="title" className="h-5 w-44" />
          <Skeleton shape="text" className="h-3.5 w-60 max-w-full" />
        </div>
        {showHeaderAction && <Skeleton shape="control" className="h-8 w-24" />}
      </div>

      <div
        style={{ minHeight: height }}
        className="mt-4 flex flex-col justify-end rounded-nx-md border border-nx-line bg-nx-raised/40 p-4"
      >
        {plotContent}
      </div>

      {showLegend && (
        <div className="mt-4 flex flex-wrap gap-2">
          {Array.from({ length: 3 }, (_, idx) => (
            <Skeleton key={idx} shape="chip" className="h-5 w-20" />
          ))}
        </div>
      )}
    </Card>
  );
}

export interface WidgetListSkeletonProps {
  rows?: number;
  showAvatar?: boolean;
  showMeta?: boolean;
  showHeader?: boolean;
  className?: string;
}

/** Structural list widget skeleton for recent activity, events, and checklist cards. */
export function WidgetListSkeleton({
  rows = 5,
  showAvatar = true,
  showMeta = true,
  showHeader = true,
  className,
}: WidgetListSkeletonProps) {
  return (
    <Card
      aria-hidden="true"
      data-testid="widget-list-skeleton"
      className={cn("border-nx-line bg-nx-surface p-5", className)}
    >
      {showHeader && (
        <div className="mb-4 flex items-center justify-between gap-2 border-b border-nx-line pb-3">
          <Skeleton shape="title" className="h-5 w-40" />
          <Skeleton shape="chip" className="h-5 w-16" />
        </div>
      )}
      <div className="space-y-3">
        {Array.from({ length: Math.max(1, rows) }, (_, idx) => (
          <div
            key={idx}
            className="flex items-center gap-3 rounded-nx-md border border-nx-line bg-nx-raised/40 p-3"
          >
            {showAvatar && <Skeleton shape="circle" className="h-9 w-9 shrink-0" />}
            <div className="min-w-0 flex-1 space-y-1.5">
              <Skeleton shape="text" className={idx % 2 === 0 ? "w-3/5" : "w-2/3"} />
              <Skeleton shape="text" className="h-3 w-2/5" />
            </div>
            {showMeta && <Skeleton shape="chip" className="ms-auto h-5 w-16 shrink-0" />}
          </div>
        ))}
      </div>
    </Card>
  );
}

export interface DashboardOverviewSkeletonProps {
  kpiCount?: number;
  charts?: 1 | 2;
  showTabs?: boolean;
  showRecentWidget?: boolean;
  className?: string;
}

/** Structural dashboard overview skeleton composing KPI row, chart cards, and recent list widget. */
export function DashboardOverviewSkeleton({
  kpiCount = 4,
  charts = 2,
  showTabs = false,
  showRecentWidget = true,
  className,
}: DashboardOverviewSkeletonProps) {
  return (
    <div
      aria-hidden="true"
      data-testid="dashboard-overview-skeleton"
      className={cn("flex flex-col gap-5", className)}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1.5">
          <Skeleton shape="title" className="h-7 w-56" />
          <Skeleton shape="text" className="h-4 w-72 max-w-full" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton shape="control" className="h-9 w-24" />
          <Skeleton shape="control" className="h-9 w-28" />
        </div>
      </div>

      {showTabs && (
        <div className="flex flex-wrap items-center gap-2 border-b border-nx-line pb-2">
          {Array.from({ length: 4 }, (_, idx) => (
            <Skeleton key={idx} shape="control" className="h-9 w-24" />
          ))}
        </div>
      )}

      <KpiRowSkeleton count={kpiCount} columns={kpiCount <= 2 ? 2 : kpiCount === 3 ? 3 : 4} />

      <div className={cn("grid grid-cols-1 gap-4", charts === 2 && "lg:grid-cols-2")}>
        <ChartCardSkeleton variant="area" />
        {charts === 2 && <ChartCardSkeleton variant="donut" />}
      </div>

      {showRecentWidget && <WidgetListSkeleton rows={5} showAvatar showMeta />}
    </div>
  );
}

export interface ComposerFormSkeletonProps {
  showPreviewPane?: boolean;
  showSteps?: boolean;
  fields?: number;
  className?: string;
}

/** Structural composer/wizard skeleton for email, notification, template, and multi-step setup routes. */
export function ComposerFormSkeleton({
  showPreviewPane = true,
  showSteps = false,
  fields = 4,
  className,
}: ComposerFormSkeletonProps) {
  return (
    <div
      aria-hidden="true"
      data-testid="composer-form-skeleton"
      className={cn("flex flex-col gap-5", className)}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-nx-line pb-4">
        <div className="space-y-1.5">
          <Skeleton shape="title" className="h-7 w-56" />
          <Skeleton shape="text" className="h-4 w-72 max-w-full" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton shape="control" className="h-9 w-24" />
          <Skeleton shape="control" className="h-9 w-28" />
        </div>
      </div>

      {showSteps && (
        <div className="flex flex-wrap items-center gap-3">
          {Array.from({ length: 4 }, (_, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <Skeleton shape="chip" className="h-7 w-24" />
              {idx < 3 && <div className="h-px w-6 bg-nx-line" />}
            </div>
          ))}
        </div>
      )}

      <div
        className={cn(
          showPreviewPane
            ? "grid grid-cols-1 gap-6 xl:grid-cols-12"
            : "mx-auto w-full max-w-4xl space-y-5",
        )}
      >
        <div className={cn("space-y-5", showPreviewPane && "xl:col-span-7")}>
          <Card className="space-y-5 border-nx-line bg-nx-surface p-5">
            <FormSkeleton fields={fields} columns={2} showActions={false} />
            <Skeleton shape="block" className="h-56 w-full rounded-nx-md" />
          </Card>
        </div>

        {showPreviewPane && (
          <Card className="space-y-4 border-nx-line bg-nx-surface p-5 xl:col-span-5">
            <Skeleton shape="title" className="h-5 w-40" />
            <Skeleton shape="block" className="h-24 w-full rounded-nx-md" />
            <Skeleton shape="block" className="h-28 w-full rounded-nx-md" />
            <Skeleton shape="block" className="h-20 w-full rounded-nx-md" />
          </Card>
        )}
      </div>

      <div className="flex justify-end gap-2 border-t border-nx-line pt-4">
        <Skeleton shape="control" className="h-9 w-24" />
        <Skeleton shape="control" className="h-9 w-28" />
      </div>
    </div>
  );
}

export interface DetailFormSkeletonProps {
  fields?: number;
  columns?: 1 | 2;
  showTabs?: boolean;
  className?: string;
}

/** Structural settings/detail form skeleton with header strip, optional tabs, and bordered form card. */
export function DetailFormSkeleton({
  fields = 6,
  columns = 2,
  showTabs = false,
  className,
}: DetailFormSkeletonProps) {
  return (
    <div
      aria-hidden="true"
      data-testid="detail-form-skeleton"
      className={cn("flex flex-col gap-5", className)}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-nx-line pb-4">
        <div className="space-y-1.5">
          <Skeleton shape="title" className="h-7 w-52" />
          <Skeleton shape="text" className="h-4 w-72 max-w-full" />
        </div>
        <Skeleton shape="control" className="h-9 w-28" />
      </div>

      {showTabs && (
        <div className="flex flex-wrap items-center gap-2 border-b border-nx-line pb-2">
          {Array.from({ length: 4 }, (_, idx) => (
            <Skeleton key={idx} shape="control" className="h-8 w-24" />
          ))}
        </div>
      )}

      <Card className="border-nx-line bg-nx-surface p-5">
        <FormSkeleton fields={fields} columns={columns} />
      </Card>
    </div>
  );
}
