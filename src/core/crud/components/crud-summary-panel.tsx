import { isValidElement, type ReactNode } from "react";
import { BarChart3, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@core/ui/button";
import { StatGrid, type StatGridItem, type StatGridProps } from "@core/ui/stat-card";
import { KpiRowSkeleton } from "@core/ui/skeleton-composites";
import type { useCrudI18n } from "../hooks/useCrudI18n";
import type { CrudConfig } from "../crud-config";
import { KpiCompactStrip } from "./kpi-compact-strip";

function isStatGridProps(value: unknown): value is StatGridProps {
  return (
    typeof value === "object" &&
    value !== null &&
    !isValidElement(value) &&
    Array.isArray((value as StatGridProps).items)
  );
}

export function isStatGridItemsArray(value: unknown): value is StatGridItem[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item) => typeof item === "object" && item !== null && "label" in item && "value" in item,
    )
  );
}

interface Props extends Pick<CrudConfig<unknown>, "kpiCards" | "kpiStyle"> {
  content: ReactNode;
  loading: boolean;
  collapsible: boolean;
  defaultCollapsed: boolean;
  collapsed: boolean;
  onCollapsedChange: (value: boolean) => void;
  hostToggleInTabs: boolean;
  t: ReturnType<typeof useCrudI18n>["t"];
}

export function CrudSummaryPanel({
  content,
  kpiCards,
  kpiStyle,
  loading,
  collapsible,
  defaultCollapsed,
  collapsed,
  onCollapsedChange,
  hostToggleInTabs,
  t,
}: Props) {
  return (
    <div>
      {Boolean(content) &&
        (hostToggleInTabs ? (
          !collapsed ? (
            <div
              data-testid="crud-summary-panel"
              className="overflow-hidden rounded-nx-md border border-nx-line bg-nx-surface"
            >
              <div className="flex items-center justify-between gap-2 border-b border-nx-line px-3 py-1.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-nx-ink-2">
                  <BarChart3 className="size-3.5 text-nx-ink-3" aria-hidden="true" />
                  <span>{t("crud.kpi.summary", { defaultValue: "Summary" })}</span>
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  data-testid="crud-summary-collapse"
                  aria-expanded={true}
                  aria-label={t("crud.kpi.collapse", {
                    defaultValue: "Collapse key figures",
                  })}
                  onClick={() => onCollapsedChange(true)}
                  className="h-6 gap-1 px-1.5 text-xs text-nx-ink-2 hover:bg-nx-hover hover:text-nx-ink"
                >
                  <ChevronUp className="size-3.5" aria-hidden="true" />
                </Button>
              </div>
              <div className="px-3 py-2.5">{content}</div>
            </div>
          ) : null
        ) : (
          <div
            data-testid="crud-summary-panel"
            className="overflow-hidden rounded-nx-md border border-nx-line bg-nx-surface"
          >
            <div className="flex items-center justify-between gap-2 px-3 py-1.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-nx-ink-2">
                <BarChart3 className="size-3.5 text-nx-ink-3" aria-hidden="true" />
                <span>{t("crud.kpi.summary", { defaultValue: "Summary" })}</span>
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                data-testid="crud-summary-toggle"
                aria-expanded={!collapsed}
                onClick={() => onCollapsedChange(!collapsed)}
                className="h-6 gap-1 px-1.5 text-xs text-nx-ink-2 hover:bg-nx-hover hover:text-nx-ink"
              >
                {collapsed ? (
                  <ChevronDown className="size-3.5" aria-hidden="true" />
                ) : (
                  <ChevronUp className="size-3.5" aria-hidden="true" />
                )}
              </Button>
            </div>
            {!collapsed && <div className="border-t border-nx-line px-3 py-2.5">{content}</div>}
          </div>
        ))}
      {kpiCards &&
        (kpiStyle === "compact" && isStatGridItemsArray(kpiCards) ? (
          <KpiCompactStrip
            items={kpiCards}
            loading={loading}
            collapsible={collapsible}
            defaultCollapsed={defaultCollapsed}
            collapsed={hostToggleInTabs ? collapsed : undefined}
            hideCollapsedPlaceholder={hostToggleInTabs}
            onCollapsedChange={onCollapsedChange}
          />
        ) : isStatGridItemsArray(kpiCards) ? (
          <StatGrid
            items={kpiCards}
            loading={loading}
            columns={
              kpiCards.length === 5 ? 5 : kpiCards.length === 3 ? 3 : kpiCards.length === 2 ? 2 : 4
            }
          />
        ) : isStatGridProps(kpiCards) ? (
          <StatGrid {...kpiCards} loading={loading} />
        ) : loading ? (
          <KpiRowSkeleton count={4} compact={kpiStyle === "compact"} />
        ) : (
          <>{kpiCards}</>
        ))}
    </div>
  );
}
