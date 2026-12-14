"use client";

import { Badge } from "@core/ui/badge";
import { cn } from "@core/common/utils";
import styles from "../styles/skeleton-bakeoff.module.css";
import {
  useSkeletonBakeoffViewModel,
  type BakeoffInitialParams,
} from "../viewmodels/useSkeletonBakeoffViewModel";
import { BakeoffComparisonMatrix } from "../components/BakeoffComparisonMatrix";
import { BakeoffControlToolbar } from "../components/BakeoffControlToolbar";
import { SurfaceCrmKanbanBoard } from "../components/SurfaceCrmKanbanBoard";
import { SurfaceCustomFieldForm } from "../components/SurfaceCustomFieldForm";
import { SurfaceDashboardCharts } from "../components/SurfaceDashboardCharts";
import { SurfaceDetailSheetPanel } from "../components/SurfaceDetailSheetPanel";
import { SurfaceFlsDataTable } from "../components/SurfaceFlsDataTable";
import { SurfaceShellColdLoad } from "../components/SurfaceShellColdLoad";
import { SurfaceVenueCalendar } from "../components/SurfaceVenueCalendar";

/** Props for the isolated dev-only SkeletonBakeoffView harness. */
export interface SkeletonBakeoffViewProps {
  initial?: BakeoffInitialParams;
}

/**
 * Interactive empirical skeleton bakeoff harness uniting 3 contenders across 7 SCRIPE surfaces.
 */
export function SkeletonBakeoffView({ initial }: SkeletonBakeoffViewProps) {
  const vm = useSkeletonBakeoffViewModel(initial);
  const showSurface = (id: string) => vm.surface === "all" || vm.surface === id;

  return (
    <main
      id="skeleton-bakeoff-harness"
      dir={vm.direction}
      lang={vm.language}
      data-poc-contender={vm.contender}
      data-poc-theme={vm.activeTheme}
      data-poc-reduced-motion={vm.reducedMotion ? "true" : "false"}
      className={cn(
        "min-h-screen bg-nx-ground px-4 py-6 text-nx-ink sm:px-8",
        styles.harnessRoot,
        vm.contender === "b" && styles.candBScope,
        vm.themeOverride === "light" && styles.pocThemeLight,
        vm.themeOverride === "dark" && cn("dark", styles.pocThemeDark),
      )}
    >
      <div className="mx-auto min-w-0 max-w-[1440px] space-y-5">
        <header className="space-y-2 border-b border-nx-line pb-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="neutral" className="max-w-full whitespace-normal text-start">
              {vm.tb("skeletonBakeoff.badge")}
            </Badge>
            <Badge variant="warning" className="max-w-full whitespace-normal text-start">
              {vm.tb("skeletonBakeoff.proposalBanner")}
            </Badge>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-nx-ink">
            {vm.tb("skeletonBakeoff.title")}
          </h1>
          <p className="max-w-3xl text-sm text-nx-ink-2">{vm.tb("skeletonBakeoff.subtitle")}</p>
        </header>

        <BakeoffControlToolbar
          contender={vm.contender}
          onContenderChange={vm.setContender}
          surface={vm.surface}
          onSurfaceChange={vm.setSurface}
          lifecycleState={vm.lifecycleState}
          onLifecycleStateChange={vm.handleLifecycleStateChange}
          density={vm.density}
          onDensityChange={vm.setDensity}
          activeTheme={vm.activeTheme}
          onToggleTheme={vm.handleToggleTheme}
          direction={vm.direction}
          onToggleDirection={vm.handleToggleDirection}
          reducedMotion={vm.reducedMotion}
          onToggleReducedMotion={vm.handleToggleReducedMotion}
          onSimulateLoad={vm.simulateLoadTransition}
          tb={vm.tb}
        />

        <BakeoffComparisonMatrix contender={vm.contender} telemetry={vm.telemetry} tb={vm.tb} />

        <div ref={vm.surfaceStageRef} className="space-y-5" data-testid="bakeoff-surfaces-stage">
          {showSurface("fls-table") && (
            <SurfaceFlsDataTable
              contender={vm.contender}
              state={vm.lifecycleState}
              density={vm.density}
              direction={vm.direction}
              language={vm.language}
              reducedMotion={vm.reducedMotion}
              onRetry={vm.simulateLoadTransition}
              tb={vm.tb}
            />
          )}

          {showSurface("crm-kanban") && (
            <SurfaceCrmKanbanBoard
              contender={vm.contender}
              state={vm.lifecycleState}
              density={vm.density}
              direction={vm.direction}
              language={vm.language}
              reducedMotion={vm.reducedMotion}
              onRetry={vm.simulateLoadTransition}
              tb={vm.tb}
            />
          )}

          {showSurface("venue-calendar") && (
            <SurfaceVenueCalendar
              contender={vm.contender}
              state={vm.lifecycleState}
              density={vm.density}
              direction={vm.direction}
              language={vm.language}
              reducedMotion={vm.reducedMotion}
              onRetry={vm.simulateLoadTransition}
              tb={vm.tb}
            />
          )}

          {showSurface("dashboard-charts") && (
            <SurfaceDashboardCharts
              contender={vm.contender}
              state={vm.lifecycleState}
              direction={vm.direction}
              language={vm.language}
              reducedMotion={vm.reducedMotion}
              onRetry={vm.simulateLoadTransition}
              tb={vm.tb}
            />
          )}

          {showSurface("custom-field-form") && (
            <SurfaceCustomFieldForm
              contender={vm.contender}
              state={vm.lifecycleState}
              direction={vm.direction}
              language={vm.language}
              reducedMotion={vm.reducedMotion}
              onRetry={vm.simulateLoadTransition}
              tb={vm.tb}
            />
          )}

          {showSurface("detail-sheet") && (
            <SurfaceDetailSheetPanel
              contender={vm.contender}
              state={vm.lifecycleState}
              direction={vm.direction}
              language={vm.language}
              reducedMotion={vm.reducedMotion}
              drawerOpen={vm.drawerOpen}
              onDrawerOpenChange={vm.setDrawerOpen}
              themeOverride={vm.themeOverride}
              onRetry={vm.simulateLoadTransition}
              tb={vm.tb}
            />
          )}

          {showSurface("shell-cold-load") && (
            <SurfaceShellColdLoad
              contender={vm.contender}
              state={vm.lifecycleState}
              direction={vm.direction}
              language={vm.language}
              reducedMotion={vm.reducedMotion}
              onRetry={vm.simulateLoadTransition}
              tb={vm.tb}
            />
          )}
        </div>
      </div>
    </main>
  );
}
