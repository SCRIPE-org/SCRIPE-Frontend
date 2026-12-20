"use client";

import { useModuleQueryScope } from "@core/cache";
import { useEffect, useMemo, useState } from "react";
import Link from "@core/routing/link";
import { useSearchParams } from "@core/routing/navigation";
import { GitFork, Plus, Sliders, Search, Sparkles } from "lucide-react";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { GenericSelect } from "@core/crud/components/generic-select";
import { LoadingRegion } from "@core/ui/loading-region";
import { CardGridSkeleton } from "@core/ui/skeleton-composites";
import { EmptyState } from "@core/ui/empty-state";
import { Alert, AlertDescription } from "@core/ui/alert";
import { PageHeader } from "@core/ui/page-header";
import { useI18n } from "@core/providers/i18n-provider";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { useResourcesWorkspaceViewModel } from "../viewmodels/useResourcesWorkspaceViewModel";
import { ResourceCard } from "../components/ResourceCard";
import { FirstTimeSetupWizard } from "../components/FirstTimeSetupWizard";

const ALL_CATEGORIES_VALUE = "__all_categories__";

/**
 * Documentation for module export
 */
export function ResourcesWorkspaceView() {
  const { tenantScope, isScopeReady } = useModuleQueryScope();
  return isScopeReady ? <ScopedResourcesWorkspace key={tenantScope} /> : null;
}
function ScopedResourcesWorkspace() {
  useModuleLocales(() => import("../../../locales"), "venue.resources");
  const { t, direction } = useI18n();
  const searchParams = useSearchParams();
  const vm = useResourcesWorkspaceViewModel();

  const [setupWizardOpen, setSetupWizardOpen] = useState(false);
  const allCategoriesLabel = t("resources.filters.allCategories", { defaultValue: "All Spaces" });
  const [selectedCategory, setSelectedCategory] = useState(ALL_CATEGORIES_VALUE);
  const [selectedStatus, setSelectedStatus] = useState<"all" | "active" | "setup-required">("all");

  const categories = useMemo(() => {
    const sports = Array.from(new Set(vm.allItems.map((i) => i.sportType))).filter(Boolean);
    return [
      { value: ALL_CATEGORIES_VALUE, label: allCategoriesLabel },
      ...sports.map((sport) => ({ value: sport, label: sport })),
    ];
  }, [vm.allItems, allCategoriesLabel]);

  const displayedItems = useMemo(() => {
    return vm.items.filter((item) => {
      // Category filter
      if (
        selectedCategory !== ALL_CATEGORIES_VALUE &&
        item.sportType.toLowerCase() !== selectedCategory.toLowerCase()
      ) {
        return false;
      }
      // Status filter
      if (selectedStatus === "active") {
        return item.isPublished && item.pricePerSlot != null;
      }
      if (selectedStatus === "setup-required") {
        return !item.isPublished || item.pricePerSlot == null;
      }
      return true;
    });
  }, [vm.items, selectedCategory, selectedStatus]);

  useEffect(() => {
    if (searchParams.get("setup") === "new") {
      void Promise.resolve().then(() => {
        setSetupWizardOpen(true);
      });
    }
  }, [searchParams]);

  return (
    <div className="space-y-6" dir={direction} data-testid="venue-resources-workspace">
      {/* Header with Title and Primary Actions */}
      <div className="flex flex-col gap-4 border-b border-nx-line pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <PageHeader
            icon={GitFork}
            title={t("resources.title", { defaultValue: "Resources & Spaces" })}
            description={t("resources.subtitle", {
              defaultValue:
                "Manage your resources, spaces, working hours, booking slots, and pricing.",
            })}
          />
        </div>

        <div className="flex items-center gap-2">
          {/* Settings Link to Venue Settings */}
          <Button asChild variant="outline" size="sm" className="gap-1.5 text-xs font-medium">
            <Link href="/venue/settings">
              <Sliders className="size-3.5 text-nx-ink-3" aria-hidden="true" />
              <span>{t("resources.advancedSetup", { defaultValue: "Settings" })}</span>
            </Link>
          </Button>

          {/* Primary CTA: + Add Resource / Space */}
          <Button
            size="sm"
            onClick={() => setSetupWizardOpen(true)}
            className="gap-1.5 rounded-xl bg-nx-accent-fill text-xs font-bold text-nx-on-fill hover:bg-nx-accent-fill hover:opacity-90"
          >
            <Plus className="size-4" aria-hidden="true" />
            <span>{t("resources.addCourt", { defaultValue: "+ Add Resource / Space" })}</span>
          </Button>
        </div>
      </div>

      {vm.error && (
        <Alert variant="destructive">
          <AlertDescription>{vm.error}</AlertDescription>
        </Alert>
      )}

      {/* Operational Metrics Strip derived from source-backed data */}
      {vm.metrics && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="border-nx-line rounded-2xl border bg-nx-surface p-3.5">
            <p className="text-[11px] font-semibold text-nx-ink-3">
              {t("resources.metrics.total", { defaultValue: "Total Courts & Spaces" })}
            </p>
            <p className="mt-0.5 text-xl font-bold text-nx-ink">{vm.metrics.totalSpaces}</p>
          </div>
          <div className="border-nx-line rounded-2xl border bg-nx-surface p-3.5">
            <p className="text-[11px] font-semibold text-nx-ink-3">
              {t("resources.metrics.active", { defaultValue: "Active & Bookable" })}
            </p>
            <div className="mt-0.5 flex items-center gap-1.5">
              <p className="text-xl font-bold text-success">{vm.metrics.activeSpaces}</p>
              <span className="rounded-full bg-success/10 px-1.5 py-0.5 text-[10px] font-bold text-success">
                {t("resources.metrics.ready", { defaultValue: "Ready" })}
              </span>
            </div>
          </div>
          <div className="border-nx-line rounded-2xl border bg-nx-surface p-3.5">
            <p className="text-[11px] font-semibold text-nx-ink-3">
              {t("resources.metrics.setupRequired", { defaultValue: "Setup Required" })}
            </p>
            <div className="mt-0.5 flex items-center gap-1.5">
              <p className="text-xl font-bold text-nx-warning-strong">{vm.metrics.setupRequired}</p>
              {vm.metrics.setupRequired > 0 && (
                <span className="rounded-full bg-warning/10 px-1.5 py-0.5 text-[10px] font-bold text-nx-warning-strong">
                  {t("resources.metrics.actionNeeded", { defaultValue: "Action needed" })}
                </span>
              )}
            </div>
          </div>
          <div className="border-nx-line rounded-2xl border bg-nx-surface p-3.5">
            <p className="text-[11px] font-semibold text-nx-ink-3">
              {t("resources.metrics.authorizedFacilities", {
                defaultValue: "Authorized Facilities",
              })}
            </p>
            <p className="mt-0.5 text-xl font-bold text-nx-ink">{vm.metrics.branchCount}</p>
          </div>
        </div>
      )}

      {/* Unified Filter Toolbar — Clean stacked responsive layout with zero horizontal overflow */}
      <div className="rounded-xl border border-nx-line bg-nx-surface p-3.5 space-y-3">
        {/* Row 1: Primary Controls — Search, Facility, Space / Category Select, Status Select */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 items-center">
          {/* Search Input */}
          <div className="relative w-full">
            <Search
              className="absolute start-2.5 top-2.5 size-3.5 text-nx-ink-3"
              aria-hidden="true"
            />
            <Input
              value={vm.searchQuery}
              onChange={(e) => vm.setSearchQuery(e.target.value)}
              placeholder={t("resources.search", { defaultValue: "Search courts & spaces..." })}
              className="h-9 rounded-lg ps-8 pe-3 text-xs"
            />
          </div>

          {/* Facility Filter */}
          {vm.facilities.length > 1 ? (
            <GenericSelect
              value={vm.selectedFacilityId || "__all_facilities__"}
              options={[
                {
                  value: "__all_facilities__",
                  label: t("resources.allBranches", { defaultValue: "All Facilities" }),
                },
                ...vm.facilities.map((fac) => ({ value: fac.id, label: fac.name })),
              ]}
              aria-label={t("resources.filters.facility", { defaultValue: "Facility" })}
              onValueChange={(value: string | string[]) => {
                if (typeof value === "string")
                  vm.setSelectedFacilityId(value === "__all_facilities__" ? "" : value);
              }}
              className="h-9 w-full text-xs"
            />
          ) : (
            <div className="hidden lg:block" />
          )}

          {/* Space / Category Dropdown */}
          <GenericSelect
            value={selectedCategory}
            options={categories.map((cat) => ({
              value: cat.value,
              label: cat.label,
            }))}
            aria-label={t("resources.filters.category", { defaultValue: "Space / Category" })}
            onValueChange={(value: string | string[]) => {
              if (typeof value === "string") setSelectedCategory(value);
            }}
            className="h-9 w-full text-xs"
          />

          {/* Status Dropdown */}
          <GenericSelect
            value={selectedStatus}
            options={[
              {
                value: "all",
                label: t("resources.filters.allStatuses", { defaultValue: "All Statuses" }),
              },
              {
                value: "active",
                label: t("resources.filters.active", { defaultValue: "Active & Bookable" }),
              },
              {
                value: "setup-required",
                label: t("resources.filters.setupRequired", { defaultValue: "Setup Required" }),
              },
            ]}
            aria-label={t("resources.filters.status", { defaultValue: "Status" })}
            onValueChange={(value: string | string[]) => {
              if (typeof value === "string")
                setSelectedStatus(value as "all" | "active" | "setup-required");
            }}
            className="h-9 w-full text-xs"
          />
        </div>

        {/* Row 2: Active Quick-Filter Badges (Wrapped, zero horizontal scroll) with Clear Action */}
        {(selectedCategory !== "__all_categories__" ||
          selectedStatus !== "all" ||
          vm.selectedFacilityId ||
          vm.searchQuery) && (
          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-nx-line text-xs">
            <span className="text-[11px] font-semibold text-nx-ink-3">
              {t("resources.filters.activeFilters", { defaultValue: "Active Filters:" })}
            </span>

            {selectedCategory !== "__all_categories__" && (
              <span className="inline-flex items-center gap-1.5 rounded-md bg-nx-accent-wash px-2 py-0.5 text-[11px] font-bold text-nx-accent border border-primary/30">
                {categories.find((c) => c.value === selectedCategory)?.label || selectedCategory}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setSelectedCategory(ALL_CATEGORIES_VALUE)}
                  className="h-auto w-auto p-0 hover:bg-transparent hover:opacity-75"
                  aria-label={t("resources.filters.removeCategory", {
                    defaultValue: "Remove category filter",
                  })}
                >
                  ×
                </Button>
              </span>
            )}

            {selectedStatus !== "all" && (
              <span className="inline-flex items-center gap-1.5 rounded-md bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-nx-ink border border-primary/20">
                {selectedStatus === "active"
                  ? t("resources.filters.activeAndBookable", { defaultValue: "Active & Bookable" })
                  : t("resources.filters.setupRequired", { defaultValue: "Setup Required" })}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setSelectedStatus("all")}
                  className="h-auto w-auto p-0 hover:bg-transparent hover:opacity-75"
                  aria-label={t("resources.filters.removeStatus", {
                    defaultValue: "Remove status filter",
                  })}
                >
                  ×
                </Button>
              </span>
            )}

            {vm.selectedFacilityId && (
              <span className="inline-flex items-center gap-1.5 rounded-md bg-nx-raised px-2 py-0.5 text-[11px] font-semibold text-nx-ink-2 border border-nx-line">
                {vm.facilities.find((f) => f.id === vm.selectedFacilityId)?.name ||
                  t("resources.filters.facility", { defaultValue: "Facility" })}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => vm.setSelectedFacilityId("")}
                  className="h-auto w-auto p-0 hover:bg-transparent hover:opacity-75"
                  aria-label={t("resources.filters.removeFacility", {
                    defaultValue: "Remove facility filter",
                  })}
                >
                  ×
                </Button>
              </span>
            )}

            {vm.searchQuery && (
              <span className="inline-flex items-center gap-1.5 rounded-md bg-nx-raised px-2 py-0.5 text-[11px] font-semibold text-nx-ink-2 border border-nx-line">
                &ldquo;{vm.searchQuery}&rdquo;
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => vm.setSearchQuery("")}
                  className="h-auto w-auto p-0 hover:bg-transparent hover:opacity-75"
                  aria-label={t("resources.filters.removeSearch", {
                    defaultValue: "Remove search filter",
                  })}
                >
                  ×
                </Button>
              </span>
            )}

            <Button
              variant="ghost"
              size="sm"
              type="button"
              onClick={() => {
                setSelectedCategory(ALL_CATEGORIES_VALUE);
                setSelectedStatus("all");
                vm.setSelectedFacilityId("");
                vm.setSearchQuery("");
              }}
              className="h-6 px-2 text-[10px] text-nx-ink-3 hover:text-nx-ink ms-auto"
            >
              {t("resources.filters.resetAll", { defaultValue: "Reset All" })}
            </Button>
          </div>
        )}
      </div>

      {/* Loading state */}
      {vm.loading ? (
        <LoadingRegion loading={true}>
          <CardGridSkeleton count={6} />
        </LoadingRegion>
      ) : vm.allItems.length === 0 ? (
        /* Empty State: First-time setup onboarding */
        <EmptyState
          icon={Sparkles}
          title={t("resources.empty.title", { defaultValue: "No courts or spaces yet" })}
          description={t("resources.empty.description", {
            defaultValue:
              "Set up your branch and courts in under two minutes with the simplified operator journey.",
          })}
          action={
            <Button
              onClick={() => setSetupWizardOpen(true)}
              className="gap-2 bg-nx-accent-fill font-bold text-nx-on-fill hover:bg-nx-accent-fill hover:opacity-90"
            >
              <Sparkles className="size-4" aria-hidden="true" />
              <span>{t("resources.empty.action", { defaultValue: "Start Setup Journey" })}</span>
            </Button>
          }
        />
      ) : displayedItems.length === 0 ? (
        <div className="py-12 text-center text-xs text-nx-ink-3">
          {t("resources.emptySearch", { defaultValue: "No courts match your search filter." })}
        </div>
      ) : (
        /* Courts Grid + Add New Empty Card */
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3">
          {displayedItems.map((item) => (
            <ResourceCard
              key={item.id}
              item={item}
              onDelete={vm.deleteResource}
              onDeleted={vm.refresh}
            />
          ))}

          {/* Add New Court / Space Empty Card */}
          <Button
            type="button"
            onClick={() => setSetupWizardOpen(true)}
            variant="outline"
            className="border-nx-line bg-nx-raised group flex h-auto min-h-[140px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center whitespace-normal transition-all hover:border-primary/60 hover:bg-nx-accent-wash"
          >
            <div className="mb-2.5 flex size-11 items-center justify-center rounded-full bg-nx-accent-wash text-nx-ink transition-transform group-hover:scale-110 dark:text-nx-accent">
              <Plus className="size-5" />
            </div>
            <span className="text-xs font-bold text-nx-ink transition-colors group-hover:text-primary">
              {t("resources.addCourt", { defaultValue: "+ Add New Court / Space" })}
            </span>
            <span className="mt-1 max-w-[200px] text-[11px] text-nx-ink-3">
              {t("resources.addCourtDescription", {
                defaultValue: "Padel Court, Football Field, Pool, Studio, or any other space",
              })}
            </span>
          </Button>
        </div>
      )}

      {/* First-Time Setup Wizard Modal */}
      <FirstTimeSetupWizard
        open={setupWizardOpen}
        onOpenChange={setSetupWizardOpen}
        onSubmit={vm.executeFirstTimeSetup}
        submitting={vm.wizardSubmitting}
        errorMessage={vm.error}
        facilities={vm.facilities}
        lastResults={vm.lastSetupResults}
      />
    </div>
  );
}
