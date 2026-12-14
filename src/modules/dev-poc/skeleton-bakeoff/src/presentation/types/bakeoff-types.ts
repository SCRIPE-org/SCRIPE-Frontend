/**
 * Contender identifiers evaluated in the UX-DEC-01 empirical skeleton bakeoff.
 */
export type BakeoffContenderId = "a" | "b" | "c";

/**
 * Operational surface identifiers covering all 7 required SCRIPE surface archetypes.
 */
export type BakeoffSurfaceId =
  | "all"
  | "fls-table"
  | "crm-kanban"
  | "venue-calendar"
  | "dashboard-charts"
  | "custom-field-form"
  | "detail-sheet"
  | "shell-cold-load";

/**
 * Controlled UI data lifecycle states modeled across every surface.
 */
export type BakeoffLifecycleState =
  | "initial_loading"
  | "ready"
  | "background_refresh"
  | "confirmed_empty"
  | "error";

/**
 * Supported density levels mirroring UX-DEC-07-G.
 */
export type BakeoffDensity = "compact" | "standard" | "comfortable";

/**
 * Live DOM and accessibility telemetry snapshot collected inside the harness.
 */
export interface BakeoffTelemetrySnapshot {
  domNodes: number;
  ariaBusyCount: number;
  ariaLiveCount: number;
  ariaHiddenCount: number;
  inertCount: number;
}
