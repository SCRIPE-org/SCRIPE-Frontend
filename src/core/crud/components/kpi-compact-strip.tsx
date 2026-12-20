import { isValidElement, useState } from "react";
import { ChevronDown, ChevronUp, type LucideIcon } from "lucide-react";
import { cn } from "@core/common/utils";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Skeleton } from "@core/ui/skeleton";
import type { StatGridItem } from "@core/ui/stat-card";
import { useCrudI18n } from "../hooks/useCrudI18n";

const COMPACT_KPI_COLS: Record<number, string> = {
  1: "grid-cols-1",
  2: "grid-cols-2",
  3: "grid-cols-2 sm:grid-cols-3",
  4: "grid-cols-2 lg:grid-cols-4",
  5: "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5",
  6: "grid-cols-2 sm:grid-cols-3 lg:grid-cols-6",
};

export interface KpiCompactStripProps {
  items: StatGridItem[];
  loading?: boolean;
  collapsible?: boolean;
  defaultCollapsed?: boolean;
  /** Controlled collapsed state (used when `Summary v` toggle lives on the underline tab bar). */
  collapsed?: boolean;
  /** Suppresses the standalone collapsed bar when an external host renders the `Summary v` toggle. */
  hideCollapsedPlaceholder?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  className?: string;
}

/**
 * KpiCompactStrip — the ultra-slim horizontal Summary strip (`14-summary.png`).
 *
 * Desktop (`>= md`): single horizontal row with inline `label  value` pairs,
 * vertical hairline dividers, and a subtle trailing collapse chevron.
 * Mobile (`< md`): crisp 2-column grid of stacked metric pairs (`mobile-390/14-summary.png`).
 */
export function KpiCompactStrip({
  items,
  loading = false,
  collapsible = false,
  defaultCollapsed = false,
  collapsed: controlledCollapsed,
  hideCollapsedPlaceholder = false,
  onCollapsedChange,
  className,
}: KpiCompactStripProps) {
  const { t, direction } = useCrudI18n();
  const [internalCollapsed, setInternalCollapsed] = useState<boolean>(Boolean(defaultCollapsed));
  const [mobileExpanded, setMobileExpanded] = useState<boolean>(false);

  if (!items || items.length === 0) return null;

  const isControlled = controlledCollapsed !== undefined;
  const isCollapsed = isControlled ? controlledCollapsed : internalCollapsed;

  const ariaLabel = t("crud.kpi.ariaLabel", { defaultValue: "Key figures" });
  const handleToggleCollapse = () => {
    const next = !isCollapsed;
    if (!isControlled) {
      setInternalCollapsed(next);
    }
    onCollapsedChange?.(next);
  };

  if (collapsible && isCollapsed) {
    if (hideCollapsedPlaceholder) {
      return null;
    }
    return (
      <div
        dir={direction}
        data-testid="kpi-compact-strip"
        data-collapsed="true"
        className={cn(
          "flex min-h-9 items-center justify-between gap-2 rounded-nx-md border border-nx-line bg-nx-surface px-3 py-1.5",
          className,
        )}
      >
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate text-xs font-medium text-nx-ink-2">{ariaLabel}</span>
          <Badge variant="neutral" className="rounded-full px-1.5 py-0 text-[11px] tabular-nums">
            {items.length}
          </Badge>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={handleToggleCollapse}
          aria-expanded={false}
          aria-label={t("crud.kpi.expand", { defaultValue: "Expand key figures" })}
          className="h-7 w-7 shrink-0 text-nx-ink-2 hover:text-nx-ink"
        >
          <ChevronDown className="size-4" aria-hidden="true" />
        </Button>
      </div>
    );
  }

  const gridColsClass =
    COMPACT_KPI_COLS[items.length] ?? "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4";

  const handleCollapseClick = () => {
    if (!isControlled && mobileExpanded) {
      setMobileExpanded(false);
      return;
    }
    handleToggleCollapse();
  };

  return (
    <div
      dir={direction}
      data-testid="kpi-compact-strip"
      data-collapsed="false"
      data-mobile-expanded={isControlled || mobileExpanded ? "true" : "false"}
      className={cn("overflow-hidden rounded-nx-md border border-nx-line bg-nx-surface", className)}
    >
      {!isControlled && !mobileExpanded && (
        <div
          data-testid="kpi-compact-mobile-summary"
          className="flex min-h-9 items-center justify-between gap-2 px-3 py-1.5 md:hidden"
        >
          <div className="flex min-w-0 items-center gap-2">
            <span className="truncate text-xs font-medium text-nx-ink-2">{ariaLabel}</span>
            <Badge variant="neutral" className="rounded-full px-1.5 py-0 text-[11px] tabular-nums">
              {items.length}
            </Badge>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setMobileExpanded(true)}
            aria-expanded={false}
            aria-label={t("crud.kpi.expand", { defaultValue: "Expand key figures" })}
            data-testid="kpi-compact-mobile-expand"
            className="h-7 w-7 shrink-0 text-nx-ink-2 hover:text-nx-ink"
          >
            <ChevronDown className="size-4" aria-hidden="true" />
          </Button>
        </div>
      )}

      <div
        className={cn(
          isControlled || mobileExpanded ? "flex items-stretch" : "hidden md:flex md:items-stretch",
        )}
      >
        <ul
          className={cn("-ms-px -mt-px grid min-w-0 flex-1 list-none p-0", gridColsClass)}
          aria-label={ariaLabel}
        >
          {items.map((item, index) => {
            const trendSign = item.trend ? (Math.sign(item.trend.value) < 0 ? "−" : "+") : "";
            const trendIsGood = item.trend
              ? item.invertTrend
                ? item.trend.value <= 0
                : item.trend.value >= 0
              : false;
            const Icon = item.icon;
            const iconNode = Icon ? (
              isValidElement(Icon) ? (
                <span className="shrink-0 text-nx-ink-3 [&>svg]:size-3.5" aria-hidden="true">
                  {Icon}
                </span>
              ) : (
                (() => {
                  const IconComp = Icon as LucideIcon;
                  return (
                    <IconComp className="size-3.5 shrink-0 text-nx-ink-3" aria-hidden="true" />
                  );
                })()
              )
            ) : null;

            const itemIsLoading = Boolean(loading || item.isLoading);
            const content = (
              <>
                {iconNode && <div className="shrink-0">{iconNode}</div>}
                <div className="flex min-w-0 flex-1 flex-col gap-0.5 md:flex-row md:items-center md:justify-between md:gap-2.5">
                  <span className="truncate text-xs font-medium text-nx-ink-3">{item.label}</span>
                  {itemIsLoading ? (
                    <Skeleton shape="title" className="h-4 w-14 shrink-0" />
                  ) : (
                    <span className="flex min-w-0 shrink-0 flex-wrap items-baseline gap-1.5">
                      <span className="min-w-0 max-w-full truncate text-base font-bold tabular-nums leading-tight text-nx-ink md:text-sm md:leading-none">
                        {item.value}
                      </span>
                      {item.suffix && (
                        <span className="text-xs font-medium text-nx-ink-3">{item.suffix}</span>
                      )}
                      {item.trend && (
                        <span
                          className={cn(
                            "text-xs font-medium tabular-nums",
                            Math.sign(item.trend.value) === 0
                              ? "text-nx-ink-3"
                              : trendIsGood
                                ? "text-success"
                                : "text-destructive",
                          )}
                        >
                          {trendSign}
                          {Math.abs(item.trend.value)}%
                        </span>
                      )}
                    </span>
                  )}
                </div>
              </>
            );

            return (
              <li
                key={item.id ?? `${item.label}-${index}`}
                className={cn(
                  "min-w-0 border-s border-t border-nx-line bg-nx-surface",
                  item.active && "bg-nx-accent-wash",
                )}
              >
                {item.onClick ? (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={item.onClick}
                    className="flex h-full w-full min-w-0 items-center justify-start gap-2 rounded-none px-3 py-2 text-start font-normal transition-colors duration-nx-micro ease-nx-enter hover:bg-nx-hover active:shadow-none focus-visible:outline-none focus-visible:shadow-nx-focus md:px-4 md:py-2"
                  >
                    {content}
                  </Button>
                ) : (
                  <div className="flex h-full min-w-0 items-center gap-2 px-3 py-2 md:px-4 md:py-2">
                    {content}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        {(collapsible || (!isControlled && mobileExpanded)) && (
          <div
            className={cn(
              "shrink-0 items-center border-s border-nx-line bg-nx-surface px-1.5",
              collapsible ? "flex" : "flex md:hidden",
            )}
          >
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={handleCollapseClick}
              aria-expanded={true}
              aria-label={t("crud.kpi.collapse", { defaultValue: "Collapse key figures" })}
              className="h-7 w-7 text-nx-ink-3 hover:text-nx-ink"
            >
              <ChevronUp className="size-4" aria-hidden="true" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
