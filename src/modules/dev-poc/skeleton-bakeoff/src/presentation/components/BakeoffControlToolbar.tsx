"use client";

import { Button } from "@core/ui/button";
import { Card, CardContent } from "@core/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { cn } from "@core/common/utils";
import { getPreviewPortalThemeClassName } from "./BakeoffSkeletonAdapters";
import type {
  BakeoffContenderId,
  BakeoffDensity,
  BakeoffLifecycleState,
  BakeoffSurfaceId,
} from "../types/bakeoff-types";

/** Props for the interactive bakeoff control bar. */
export interface BakeoffControlToolbarProps {
  contender: BakeoffContenderId;
  onContenderChange: (next: BakeoffContenderId) => void;
  surface: BakeoffSurfaceId;
  onSurfaceChange: (next: BakeoffSurfaceId) => void;
  lifecycleState: BakeoffLifecycleState;
  onLifecycleStateChange: (next: BakeoffLifecycleState) => void;
  density: BakeoffDensity;
  onDensityChange: (next: BakeoffDensity) => void;
  activeTheme: "light" | "dark";
  themeOverride?: "light" | "dark" | null;
  onToggleTheme: () => void;
  direction: "ltr" | "rtl";
  onToggleDirection: () => void;
  reducedMotion: boolean;
  onToggleReducedMotion: () => void;
  onSimulateLoad: () => void;
  tb: (key: string) => string;
}

const CONTENDERS: readonly BakeoffContenderId[] = ["a", "b", "c"];
const SURFACES: readonly { id: BakeoffSurfaceId; key: string }[] = [
  { id: "all", key: "skeletonBakeoff.controls.allSurfaces" },
  { id: "fls-table", key: "skeletonBakeoff.surfaces.flsTable.title" },
  { id: "crm-kanban", key: "skeletonBakeoff.surfaces.crmKanban.title" },
  { id: "venue-calendar", key: "skeletonBakeoff.surfaces.venueCalendar.title" },
  { id: "dashboard-charts", key: "skeletonBakeoff.surfaces.dashboardCharts.title" },
  { id: "custom-field-form", key: "skeletonBakeoff.surfaces.customFieldForm.title" },
  { id: "detail-sheet", key: "skeletonBakeoff.surfaces.detailSheet.title" },
  { id: "shell-cold-load", key: "skeletonBakeoff.surfaces.shellColdLoad.title" },
];
const STATES: readonly BakeoffLifecycleState[] = [
  "initial_loading",
  "ready",
  "background_refresh",
  "confirmed_empty",
  "error",
];
const DENSITIES: readonly BakeoffDensity[] = ["compact", "standard", "comfortable"];

/**
 * Interactive control toolbar built purely with `@core/ui/*` primitives to switch contenders,
 * surfaces, data lifecycle states, density, theme, direction, and reduced motion.
 */
export function BakeoffControlToolbar({
  contender,
  onContenderChange,
  surface,
  onSurfaceChange,
  lifecycleState,
  onLifecycleStateChange,
  density,
  onDensityChange,
  activeTheme,
  themeOverride = null,
  onToggleTheme,
  direction,
  onToggleDirection,
  reducedMotion,
  onToggleReducedMotion,
  onSimulateLoad,
  tb,
}: BakeoffControlToolbarProps) {
  const portalThemeClass = getPreviewPortalThemeClassName(themeOverride);
  return (
    <Card className="border-nx-line bg-nx-surface">
      <CardContent className="space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <fieldset
            className="m-0 flex flex-wrap items-center gap-2 border-0 p-0"
            aria-label={tb("skeletonBakeoff.controls.contenderLabel")}
          >
            {CONTENDERS.map((id) => (
              <Button
                key={id}
                type="button"
                size="sm"
                data-testid={`contender-tab-${id}`}
                variant={contender === id ? "secondary" : "outline"}
                aria-pressed={contender === id}
                onClick={() => onContenderChange(id)}
                className={cn(contender === id && "border-nx-accent font-semibold")}
              >
                {tb(`skeletonBakeoff.contenders.${id}.short`)}
              </Button>
            ))}
          </fieldset>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="default"
              data-testid="simulate-load-btn"
              onClick={onSimulateLoad}
            >
              {tb("skeletonBakeoff.controls.simulateLoadBtn")}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              data-testid="toggle-theme-btn"
              onClick={onToggleTheme}
            >
              {tb("skeletonBakeoff.controls.themeLabel")}:{" "}
              {activeTheme === "dark"
                ? tb("skeletonBakeoff.controls.themeDark")
                : tb("skeletonBakeoff.controls.themeLight")}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              data-testid="toggle-dir-btn"
              onClick={onToggleDirection}
            >
              {tb("skeletonBakeoff.controls.directionLabel")}:{" "}
              {direction === "rtl"
                ? tb("skeletonBakeoff.controls.dirRtl")
                : tb("skeletonBakeoff.controls.dirLtr")}
            </Button>
            <Button
              type="button"
              size="sm"
              variant={reducedMotion ? "secondary" : "outline"}
              data-testid="toggle-motion-btn"
              aria-pressed={reducedMotion}
              onClick={onToggleReducedMotion}
            >
              {reducedMotion
                ? tb("skeletonBakeoff.controls.motionReduce")
                : tb("skeletonBakeoff.controls.motionNormal")}
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 border-t border-nx-line pt-3 sm:grid-cols-3">
          <div className="space-y-1">
            <span id="poc-surface-label" className="text-xs font-medium text-nx-ink-2">
              {tb("skeletonBakeoff.controls.surfaceLabel")}
            </span>
            <Select
              dir={direction}
              value={surface}
              onValueChange={(v) => onSurfaceChange(v as BakeoffSurfaceId)}
            >
              <SelectTrigger data-testid="surface-select" aria-labelledby="poc-surface-label">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className={portalThemeClass}>
                {SURFACES.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {tb(item.key)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <span id="poc-state-label" className="text-xs font-medium text-nx-ink-2">
              {tb("skeletonBakeoff.controls.stateLabel")}
            </span>
            <Select
              dir={direction}
              value={lifecycleState}
              onValueChange={(v) => onLifecycleStateChange(v as BakeoffLifecycleState)}
            >
              <SelectTrigger data-testid="state-select" aria-labelledby="poc-state-label">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className={portalThemeClass}>
                {STATES.map((st) => (
                  <SelectItem key={st} value={st}>
                    {tb(`skeletonBakeoff.states.${st}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <span id="poc-density-label" className="text-xs font-medium text-nx-ink-2">
              {tb("skeletonBakeoff.controls.densityLabel")}
            </span>
            <Select
              dir={direction}
              value={density}
              onValueChange={(v) => onDensityChange(v as BakeoffDensity)}
            >
              <SelectTrigger data-testid="density-select" aria-labelledby="poc-density-label">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className={portalThemeClass}>
                {DENSITIES.map((d) => (
                  <SelectItem key={d} value={d}>
                    {tb(
                      `skeletonBakeoff.controls.density${d.charAt(0).toUpperCase()}${d.slice(1)}`,
                    )}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <p className="text-xs text-nx-ink-3" data-testid="contender-tagline">
          {tb(`skeletonBakeoff.contenders.${contender}.tagline`)}
        </p>
      </CardContent>
    </Card>
  );
}
