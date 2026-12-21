"use client";

import React, { useState, useMemo } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@core/ui/dialog";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Badge } from "@core/ui/badge";
import {
  Search,
  Plus,
  Check,
  CheckCircle2,
  Trash2,
  Sparkles,
  TrendingUp,
  Compass,
  AlertTriangle,
  Layers,
  Zap,
  PieChart,
  History,
  BarChart3,
  Bell,
  Headphones,
  LayoutGrid,
  X,
} from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import type {
  TenantWidgetId,
  TenantWidgetCategory,
  TenantOverviewWidgetItem,
} from "./tenantCustomizationTypes";
import {
  TENANT_WIDGET_REGISTRY,
  getEligibleWidgetDefinitions,
  type WidgetAccessContext,
} from "./tenantWidgetRegistry";

const FAIL_CLOSED_WIDGET_ACCESS: WidgetAccessContext = {
  hasPermission: () => false,
};

const ICON_MAP: Record<string, React.ElementType> = {
  Sparkles,
  TrendingUp,
  Compass,
  AlertTriangle,
  Layers,
  Zap,
  PieChart,
  History,
  BarChart3,
  Bell,
  Headphones,
};

interface TenantWidgetLibraryDialogProps {
  isOpen: boolean;
  onClose: () => void;
  currentWidgets: TenantOverviewWidgetItem[];
  onAddWidget: (widgetId: TenantWidgetId) => void;
  onRemoveWidget?: (widgetId: TenantWidgetId) => void;
  /** Authorization & module entitlement context (fails closed when omitted). */
  widgetAccess?: WidgetAccessContext;
}

type StatusFilter = "all" | "available" | "added";

const CATEGORIES: { id: TenantWidgetCategory | "all"; labelKey: string; defaultLabel: string }[] = [
  {
    id: "all",
    labelKey: "tenantCommandCenter.library.categories.all",
    defaultLabel: "All Categories",
  },
  {
    id: "overview",
    labelKey: "tenantCommandCenter.library.categories.overview",
    defaultLabel: "Overview",
  },
  {
    id: "analytics",
    labelKey: "tenantCommandCenter.library.categories.analytics",
    defaultLabel: "Analytics",
  },
  {
    id: "operations",
    labelKey: "tenantCommandCenter.library.categories.operations",
    defaultLabel: "Operations",
  },
  {
    id: "productivity",
    labelKey: "tenantCommandCenter.library.categories.productivity",
    defaultLabel: "Productivity",
  },
  {
    id: "people",
    labelKey: "tenantCommandCenter.library.categories.people",
    defaultLabel: "People & Support",
  },
];

export function TenantWidgetLibraryDialog({
  isOpen,
  onClose,
  currentWidgets,
  onAddWidget,
  onRemoveWidget,
  widgetAccess = FAIL_CLOSED_WIDGET_ACCESS,
}: TenantWidgetLibraryDialogProps) {
  const { t } = useI18n();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<TenantWidgetCategory | "all">("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const eligibleWidgets = useMemo(
    () => getEligibleWidgetDefinitions(widgetAccess, TENANT_WIDGET_REGISTRY),
    [widgetAccess],
  );

  const eligibleWidgetIds = useMemo(
    () => new Set(eligibleWidgets.map((w) => w.id)),
    [eligibleWidgets],
  );

  const existingWidgetIds = useMemo(
    () =>
      new Set(
        currentWidgets.filter((w) => eligibleWidgetIds.has(w.widgetId)).map((w) => w.widgetId),
      ),
    [currentWidgets, eligibleWidgetIds],
  );

  const totalCount = eligibleWidgets.length;
  const addedCount = existingWidgetIds.size;
  const availableCount = Math.max(0, totalCount - addedCount);

  const filteredWidgets = useMemo(() => {
    return eligibleWidgets
      .filter((def) => {
        const isAdded = def.singleton && existingWidgetIds.has(def.id);

        // Status filter
        if (statusFilter === "available" && isAdded) return false;
        if (statusFilter === "added" && !isAdded) return false;

        // Category match
        if (selectedCategory !== "all" && def.category !== selectedCategory) {
          return false;
        }

        // Search match
        if (searchQuery.trim()) {
          const query = searchQuery.toLowerCase();
          const title = (t(def.titleKey) || def.id).toLowerCase();
          const desc = (t(def.descriptionKey) || "").toLowerCase();
          return title.includes(query) || desc.includes(query);
        }

        return true;
      })
      .sort((a, b) => {
        // In "all" mode, sort available widgets first so users easily discover what to add
        if (statusFilter === "all") {
          const aAdded = existingWidgetIds.has(a.id);
          const bAdded = existingWidgetIds.has(b.id);
          if (aAdded !== bAdded) return aAdded ? 1 : -1;
        }
        return 0;
      });
  }, [eligibleWidgets, searchQuery, selectedCategory, statusFilter, existingWidgetIds, t]);

  const handleAdd = (widgetId: TenantWidgetId) => {
    if (!eligibleWidgetIds.has(widgetId)) return;
    onAddWidget(widgetId);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="flex max-w-3xl flex-col gap-4 p-6 sm:max-h-[88vh]">
        {/* Header with Title and Quick Stats */}
        <DialogHeader className="shrink-0 space-y-1">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <DialogTitle className="flex items-center gap-2 text-lg font-bold">
                <LayoutGrid className="h-5 w-5 text-nx-accent" aria-hidden="true" />
                <span>{t("tenantCommandCenter.library.title") || "Widget Library"}</span>
              </DialogTitle>
              <p className="mt-0.5 text-xs text-nx-ink-3">
                {t("tenantCommandCenter.library.subtitle") ||
                  "Select widgets to add to your organization overview workspace."}
              </p>
            </div>

            {/* Visual Workspace Stats Counters */}
            <div className="flex shrink-0 items-center gap-2 self-start sm:self-auto">
              <div className="flex items-center gap-1.5 rounded-lg border border-success/20 bg-success/10 px-2.5 py-1 text-xs font-semibold text-success">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {addedCount} {t("tenantCommandCenter.library.alreadyAdded") || "Added"}
                </span>
              </div>
              <div className="flex items-center gap-1.5 rounded-lg border border-nx-line-hi bg-nx-accent-wash px-2.5 py-1 text-xs font-semibold text-nx-accent">
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {availableCount} {t("tenantCommandCenter.library.readyToAdd") || "Available"}
                </span>
              </div>
            </div>
          </div>
        </DialogHeader>

        {/* Filter Controls */}
        <div className="shrink-0 space-y-2.5">
          {/* Search Input */}
          <div className="relative">
            <Search className="absolute start-3 top-2.5 h-4 w-4 text-nx-ink-3" aria-hidden="true" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label={
                t("tenantCommandCenter.library.searchPlaceholder") || "Search available widgets..."
              }
              placeholder={
                t("tenantCommandCenter.library.searchPlaceholder") || "Search available widgets..."
              }
              className="h-9 border-nx-line bg-nx-raised pe-8 ps-9 text-xs text-nx-ink"
            />
            {searchQuery && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setSearchQuery("")}
                aria-label={t("common.clear")}
                className="absolute end-2.5 top-2.5 h-auto w-auto cursor-pointer p-0 text-nx-ink-3 hover:bg-transparent hover:text-nx-ink"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </Button>
            )}
          </div>

          {/* Segmented Status Tabs (All vs Available vs In Dashboard) */}
          <div className="flex items-center gap-1 rounded-xl border border-nx-line bg-nx-raised p-1 text-xs">
            <Button
              type="button"
              variant="ghost"
              aria-pressed={statusFilter === "all"}
              onClick={() => setStatusFilter("all")}
              className={`h-auto flex-1 cursor-pointer gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                statusFilter === "all"
                  ? "border border-nx-line bg-nx-surface text-nx-ink hover:bg-nx-surface"
                  : "text-nx-ink-3 hover:bg-nx-raised hover:text-nx-ink"
              }`}
            >
              <span>{t("tenantCommandCenter.library.allWidgets") || "All Widgets"}</span>
              <Badge variant="secondary" className="h-4 px-1.5 py-0 text-[11px]">
                {totalCount}
              </Badge>
            </Button>

            <Button
              type="button"
              variant="ghost"
              aria-pressed={statusFilter === "available"}
              onClick={() => setStatusFilter("available")}
              className={`h-auto flex-1 cursor-pointer gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                statusFilter === "available"
                  ? "border border-nx-accent/40 bg-nx-accent-wash font-semibold text-nx-accent hover:bg-nx-accent-wash"
                  : "text-nx-ink-3 hover:bg-nx-raised hover:text-nx-ink"
              }`}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t("tenantCommandCenter.library.readyToAdd") || "Available to Add"}</span>
              <span
                className={`rounded-full px-1.5 py-0 text-[11px] font-bold ${
                  statusFilter === "available"
                    ? "bg-nx-accent/15 text-nx-accent"
                    : "bg-nx-accent-wash text-nx-accent"
                }`}
              >
                {availableCount}
              </span>
            </Button>

            <Button
              type="button"
              variant="ghost"
              aria-pressed={statusFilter === "added"}
              onClick={() => setStatusFilter("added")}
              className={`h-auto flex-1 cursor-pointer gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                statusFilter === "added"
                  ? "bg-success font-bold text-nx-ground hover:bg-success"
                  : "text-nx-ink-3 hover:bg-nx-raised hover:text-nx-ink"
              }`}
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t("tenantCommandCenter.library.inDashboard") || "In Dashboard"}</span>
              <span
                className={`rounded-full px-1.5 py-0 text-[11px] font-bold ${
                  statusFilter === "added"
                    ? "bg-[color:color-mix(in_srgb,var(--nx-ground)_20%,transparent)] text-nx-ground"
                    : "bg-success/15 text-success"
                }`}
              >
                {addedCount}
              </span>
            </Button>
          </div>

          {/* Category Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            {CATEGORIES.map((cat) => (
              <Button
                key={cat.id}
                type="button"
                variant="ghost"
                onClick={() => setSelectedCategory(cat.id)}
                className={`h-auto cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                  selectedCategory === cat.id
                    ? "border border-nx-accent/40 bg-nx-accent-wash font-semibold text-nx-accent hover:bg-nx-accent-wash"
                    : "text-nx-ink-3 hover:bg-nx-raised hover:text-nx-ink"
                }`}
              >
                {t(cat.labelKey) || cat.defaultLabel}
              </Button>
            ))}
          </div>
        </div>

        {/* Widget Grid */}
        <div className="flex-1 overflow-y-auto py-1 pe-1">
          {filteredWidgets.length === 0 ? (
            <div className="flex min-h-[180px] flex-col items-center justify-center p-6 text-center">
              <Search className="mb-2 h-6 w-6 text-nx-ink-3 opacity-50" aria-hidden="true" />
              <p className="text-xs font-semibold text-nx-ink">
                {t("tenantCommandCenter.library.noWidgetsFound") || "No widgets found"}
              </p>
              <p className="mt-1 text-[11px] text-nx-ink-3">
                {t("tenantCommandCenter.library.tryAnotherSearch") ||
                  "Try adjusting your search terms or category filter."}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {filteredWidgets.map((def) => {
                const IconComponent = ICON_MAP[def.iconName] || Layers;
                const isAlreadyAdded = def.singleton && existingWidgetIds.has(def.id);
                const title = t(def.titleKey) || def.id;
                const desc = t(def.descriptionKey) || "";

                const widthLabel =
                  def.defaultColSpan === 12
                    ? t("tenantCommandCenter.library.widthFull")
                    : def.defaultColSpan === 8
                      ? t("tenantCommandCenter.library.widthTwoThirds")
                      : def.defaultColSpan === 6
                        ? t("tenantCommandCenter.library.widthHalf")
                        : t("tenantCommandCenter.library.widthThird");

                // Visual State 1: ALREADY ADDED TO DASHBOARD
                if (isAlreadyAdded) {
                  return (
                    <div
                      key={def.id}
                      className="relative flex flex-col justify-between rounded-xl border border-success/35 bg-success/10 p-3.5 ring-1 ring-success/20 transition-all"
                    >
                      <div>
                        <div className="mb-2 flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-success/30 bg-success/15 text-success">
                              <IconComponent className="h-4 w-4" />
                            </div>
                            <div>
                              <h4 className="flex items-center gap-1.5 text-xs font-bold leading-tight text-nx-ink">
                                <span>{title}</span>
                              </h4>
                              <span className="text-[11px] font-medium capitalize text-success/80">
                                {t(`tenantCommandCenter.library.categories.${def.category}`) ||
                                  def.category}
                              </span>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5">
                            <Badge
                              variant="outline"
                              className="border-nx-line bg-nx-raised px-1.5 py-0 text-[11px] font-normal text-nx-ink-3"
                            >
                              {widthLabel}
                            </Badge>
                            <Badge className="flex items-center gap-1 border border-success/40 bg-success/20 px-2 py-0.5 text-[11px] font-semibold text-success">
                              <Check className="h-3 w-3 text-success" />
                              <span>
                                {t("tenantCommandCenter.library.alreadyAdded") || "Added"}
                              </span>
                            </Badge>
                          </div>
                        </div>

                        <p className="mb-3 line-clamp-2 text-[11px] leading-relaxed text-nx-ink-3">
                          {desc}
                        </p>
                      </div>

                      <div className="flex items-center justify-between border-t border-success/20 pt-2.5">
                        <span className="flex items-center gap-1 text-[11px] font-medium text-success/80">
                          <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                          <span>
                            {t("tenantCommandCenter.library.inWorkspace") || "Active in Workspace"}
                          </span>
                        </span>

                        {onRemoveWidget ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => onRemoveWidget(def.id)}
                            className="h-7 cursor-pointer gap-1 border-destructive/30 px-2.5 text-[11px] text-destructive hover:border-destructive/60 hover:bg-destructive/10 hover:text-destructive"
                          >
                            <Trash2 className="h-3 w-3" />
                            <span>
                              {t("tenantCommandCenter.library.removeFromLayout") || "Remove"}
                            </span>
                          </Button>
                        ) : (
                          <div className="flex items-center gap-1 rounded bg-success/15 px-2.5 py-0.5 text-[11px] font-semibold text-success">
                            <Check className="h-3 w-3" />
                            <span>{t("tenantCommandCenter.library.alreadyAdded") || "Added"}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                }

                // Visual State 2: AVAILABLE TO ADD
                return (
                  <div
                    key={def.id}
                    className="group relative flex flex-col justify-between rounded-xl border border-nx-line bg-nx-surface p-3.5 transition-all hover:border-nx-line-hi hover:bg-nx-raised"
                  >
                    <div>
                      <div className="mb-2 flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-nx-line-hi bg-nx-accent-wash text-nx-accent transition-transform group-hover:scale-105">
                            <IconComponent className="h-4 w-4" aria-hidden="true" />
                          </div>
                          <div>
                            <h4 className="text-xs font-bold leading-tight text-nx-ink">{title}</h4>
                            <span className="text-[11px] capitalize text-nx-ink-3">
                              {t(`tenantCommandCenter.library.categories.${def.category}`) ||
                                def.category}
                            </span>
                          </div>
                        </div>

                        <Badge
                          variant="outline"
                          className="shrink-0 border-nx-line bg-nx-raised px-1.5 py-0 text-[11px] font-normal text-nx-ink-3"
                        >
                          {widthLabel}
                        </Badge>
                      </div>

                      <p className="mb-3 line-clamp-2 text-[11px] leading-relaxed text-nx-ink-2">
                        {desc}
                      </p>
                    </div>

                    <div className="flex items-center justify-between border-t border-nx-line pt-2.5">
                      <span className="text-[11px] text-nx-ink-3">
                        {def.singleton
                          ? t("tenantCommandCenter.library.singletonWidget")
                          : t("tenantCommandCenter.library.customizableWidget")}
                      </span>

                      <Button
                        type="button"
                        variant="default"
                        size="sm"
                        onClick={() => handleAdd(def.id)}
                        className="h-7 cursor-pointer gap-1.5 bg-nx-accent-fill px-3 text-[11px] font-semibold text-nx-on-fill hover:brightness-95"
                      >
                        <Plus className="h-3 w-3" aria-hidden="true" />
                        <span>{t("tenantCommandCenter.library.addWidget") || "Add Widget"}</span>
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer Summary & Done Button */}
        <div className="flex shrink-0 items-center justify-between border-t border-nx-line pt-3">
          <div className="text-xs text-nx-ink-3">
            {t("tenantCommandCenter.library.activeSummary", {
              active: addedCount,
              total: totalCount,
            })}
          </div>

          <Button
            type="button"
            variant="default"
            size="sm"
            onClick={onClose}
            className="h-8 cursor-pointer bg-nx-accent-fill px-4 text-xs font-semibold text-nx-on-fill hover:brightness-95"
          >
            {t("tenantCommandCenter.library.done") || "Done"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
