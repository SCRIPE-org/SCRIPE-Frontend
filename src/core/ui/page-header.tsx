"use client";

/**
 * PageHeader — the standard opening of every record and list page
 *
 * Anatomy: icon tile · title + status · description · actions, with an optional
 * ruled meta strip of the few figures that matter and an optional tab row.
 *
 * Before this existed each module invented its own header, which is how the
 * compliance module ended up with a per-page accent hue found nowhere else in
 * the product. One header means learning one page teaches you all of them.
 *
 * Wave K: the title row relied on the middle column's flex-1 to push the
 * actions to the inline end, which collapsed the moment a title wrapped — the
 * actions are explicitly `ms-auto` now. The meta labels were set at 10.4px (an
 * arbitrary rem fraction) and the tab strip's overflow container clipped the
 * focus ring off the first tab; both are fixed, and the scroll strip wears the
 * shell's own quiet scrollbar rather than the platform default.
 */

import * as React from "react";
import { ChevronDown, type LucideIcon } from "lucide-react";
import { cn } from "@core/common/utils";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import { LoadingRegion } from "@core/ui/loading-region";
import { Skeleton } from "@core/ui/skeleton";

export interface PageHeaderMeta {
  label: string;
  value: React.ReactNode;
}

// One literal class per entry count — Tailwind only ships classes it can see,
// so the column count cannot be interpolated. Five and six split across two
// even rows on small screens before going single-row on large ones; anything
// past six wraps in fours.
const META_COLS: Record<number, string> = {
  1: "sm:grid-cols-1",
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-3",
  4: "sm:grid-cols-4",
  5: "sm:grid-cols-3 lg:grid-cols-5",
  6: "sm:grid-cols-3 lg:grid-cols-6",
};

export interface PageHeaderProps {
  title: React.ReactNode;
  description?: React.ReactNode;
  icon?: LucideIcon;
  /** Status badges rendered inline after the title. */
  badges?: React.ReactNode;
  /** Primary and secondary actions, right-aligned (start-aligned in RTL). */
  actions?: React.ReactNode;
  /** Ruled strip of key figures beneath the title row. */
  meta?: PageHeaderMeta[];
  /** Breadcrumb or back-link slot rendered above the title. */
  eyebrow?: React.ReactNode;
  /** Tab row on the header's bottom edge — pass a <Tabs>/<TabsList>. */
  tabs?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
  /** Shows height-preserving header skeletons while page identity data loads. */
  loading?: boolean;
  /** Tighter vertical rhythm (`mb-3 space-y-2.5`) for data-first list routes. */
  compact?: boolean;
  /** Enables a toggle button to collapse or expand the `meta` strip. */
  metaCollapsible?: boolean;
  /** Initial collapsed state when `metaCollapsible` is true (default: `false`). */
  defaultMetaCollapsed?: boolean;
  /** Controlled collapsed state for the `meta` strip. */
  metaCollapsed?: boolean;
  /** Callback fired when the `meta` collapsed state changes. */
  onMetaCollapsedChange?: (collapsed: boolean) => void;
  /** Optional accessible label describing the `meta` summary region. */
  metaLabel?: string;
  /** Optional accessible toggle label when `meta` is collapsed. */
  metaExpandLabel?: string;
  /** Optional accessible toggle label when `meta` is expanded. */
  metaCollapseLabel?: string;
}

/**
 * Presentation UI component rendering the standard page header.
 */
export function PageHeader({
  title,
  description,
  icon: Icon,
  badges,
  actions,
  meta,
  eyebrow,
  tabs,
  children,
  className,
  loading = false,
  compact = false,
  metaCollapsible = false,
  defaultMetaCollapsed = false,
  metaCollapsed,
  onMetaCollapsedChange,
  metaLabel,
  metaExpandLabel,
  metaCollapseLabel,
}: PageHeaderProps) {
  const { t } = useI18n();
  const [internalMetaCollapsed, setInternalMetaCollapsed] = React.useState(defaultMetaCollapsed);
  const isMetaCollapsed = metaCollapsible ? (metaCollapsed ?? internalMetaCollapsed) : false;
  const metaRegionId = React.useId();

  const handleToggleMeta = () => {
    const next = !isMetaCollapsed;
    if (metaCollapsed === undefined) {
      setInternalMetaCollapsed(next);
    }
    onMetaCollapsedChange?.(next);
  };

  const baseExpandText = t("common.expand", { defaultValue: "Expand" });
  const baseCollapseText = t("common.collapse", { defaultValue: "Collapse" });
  const resolvedExpandLabel =
    metaExpandLabel ?? (metaLabel ? `${baseExpandText}: ${metaLabel}` : baseExpandText);
  const resolvedCollapseLabel =
    metaCollapseLabel ?? (metaLabel ? `${baseCollapseText}: ${metaLabel}` : baseCollapseText);

  const metaCellClass = compact
    ? "border-s border-t border-nx-line px-3 py-2"
    : "border-s border-t border-nx-line p-3";

  const renderMetaGrid = (withRegionId: boolean) => (
    <dl
      id={withRegionId ? metaRegionId : undefined}
      aria-label={metaLabel}
      className={cn(
        "-ms-px -mt-px grid min-w-0 flex-1 grid-cols-2",
        META_COLS[meta!.length] ?? "sm:grid-cols-4",
      )}
    >
      {meta!.map((entry) => (
        <div key={entry.label} className={metaCellClass}>
          <dt className="truncate text-[11px] font-semibold uppercase leading-none tracking-wider text-nx-ink-3">
            {entry.label}
          </dt>
          <dd className="mt-1.5 truncate text-sm font-semibold tabular-nums leading-none text-nx-ink">
            {loading ? <Skeleton shape="text" className="h-3.5 w-16" /> : entry.value}
          </dd>
        </div>
      ))}
    </dl>
  );

  const headerContent = (
    <header
      className={cn("overflow-x-clip", compact ? "mb-3 space-y-2.5" : "mb-6 space-y-4", className)}
    >
      {eyebrow}

      <div
        className={cn(
          "flex flex-wrap",
          compact ? "items-center justify-between gap-x-3 gap-y-2" : "items-start gap-x-4 gap-y-3",
        )}
      >
        {Icon &&
          (loading ? (
            <Skeleton className={cn("shrink-0 rounded-nx-md", compact ? "h-9 w-9" : "h-12 w-12")} />
          ) : (
            // The single chromatic anchor on the page. Everything else in the
            // header is ink on a neutral surface.
            <div
              className={cn(
                "grid shrink-0 place-items-center rounded-nx-md border border-nx-line bg-nx-accent-wash text-nx-accent",
                compact ? "h-9 w-9" : "h-12 w-12",
              )}
              aria-hidden="true"
            >
              <Icon className={compact ? "h-4 w-4" : "h-5 w-5"} />
            </div>
          ))}

        <div className={cn("min-w-0 flex-1", compact ? "basis-44 sm:basis-60" : "basis-60")}>
          {loading ? (
            <div className="space-y-2">
              <Skeleton shape="title" className="h-7 w-48 max-w-full" />
              {description !== undefined && (
                <Skeleton
                  shape="text"
                  className={cn(compact ? "h-3 w-64 max-w-full" : "h-4 w-80 max-w-full")}
                />
              )}
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                <h1 className="min-w-0 break-words text-balance text-xl font-bold leading-tight ltr:tracking-tight text-nx-ink">
                  {title}
                </h1>
                {badges}
              </div>
              {description && (
                <p
                  className={cn(
                    "max-w-[80ch] text-pretty",
                    compact
                      ? "mt-0.5 text-xs leading-snug text-nx-ink-3"
                      : "mt-1.5 text-sm leading-relaxed text-nx-ink-2",
                  )}
                >
                  {description}
                </p>
              )}
            </>
          )}
        </div>

        {actions && (
          <div
            className={cn(
              "flex max-w-full shrink-0 flex-wrap items-center gap-2",
              compact
                ? "ms-auto w-auto justify-end"
                : "w-full justify-start sm:ms-auto sm:w-auto sm:justify-end",
            )}
          >
            {loading ? <Skeleton shape="control" className="h-9 w-28" /> : actions}
          </div>
        )}
      </div>

      {meta && meta.length > 0 && (
        <div className="overflow-hidden rounded-nx-md border border-nx-line bg-nx-surface">
          {/* Every cell draws its own start/top hairline; the -1px offsets
              tuck the first row's and first column's lines under the container
              border, so any entry count — 3, 5, wrapped rows — rules itself
              correctly. */}
          {metaCollapsible ? (
            <div className="flex items-stretch">
              {isMetaCollapsed ? (
                <div
                  id={metaRegionId}
                  className="flex min-w-0 flex-1 items-center gap-2 px-3 py-2 text-xs text-nx-ink-2"
                >
                  <span className="truncate font-medium text-nx-ink-2">
                    {metaLabel ?? resolvedExpandLabel}
                  </span>
                  <span className="shrink-0 tabular-nums text-nx-ink-3">({meta.length})</span>
                </div>
              ) : (
                renderMetaGrid(true)
              )}
              <Button
                type="button"
                variant="ghost"
                onClick={handleToggleMeta}
                aria-expanded={!isMetaCollapsed}
                aria-controls={metaRegionId}
                aria-label={isMetaCollapsed ? resolvedExpandLabel : resolvedCollapseLabel}
                className="h-auto shrink-0 rounded-none border-s border-nx-line px-2.5 py-2 text-nx-ink-3 hover:bg-nx-hover hover:text-nx-ink"
              >
                <ChevronDown
                  aria-hidden="true"
                  className={cn(
                    "h-4 w-4 transition-transform duration-nx-micro ease-nx-enter motion-reduce:transition-none",
                    !isMetaCollapsed && "rotate-180",
                  )}
                />
              </Button>
            </div>
          ) : (
            renderMetaGrid(false)
          )}
        </div>
      )}

      {/* The negative inline margin gives the first and last tab's focus ring
          room to draw instead of being sheared off by the scroll container. */}
      {tabs && <div className="nexus-custom-scrollbar -mx-1 overflow-x-auto px-1">{tabs}</div>}

      {children}
    </header>
  );

  if (loading) {
    return (
      <LoadingRegion loading label={t("common.loading")}>
        {headerContent}
      </LoadingRegion>
    );
  }

  return headerContent;
}
