"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { stripAsciiControlChars } from "@core/common/sanitize-css";

/**
 * Tier 1 — Locked security scope. Derived from authenticated session/tenant context;
 * read-only to all charts, global filters, widget-local filters, and linked groups.
 */
export interface LockedSecurityScope {
  readonly tenantId: string;
  readonly branchId?: string | null;
  readonly actorId?: string | null;
}

/** Allowed primitive filter values across global, widget-local, and linked-group tiers. */
export type ChartFilterPrimitive = string | number | boolean | null;

/** Tier 2 — Dashboard-wide filter map. */
export type ChartFilterMap = Readonly<Record<string, ChartFilterPrimitive>>;

/** Source-owned drill action descriptor validated before navigation. */
export interface ChartDrillRequest {
  readonly originWidgetId: string;
  readonly targetRoute: string;
  readonly requiredPermission?: string;
  readonly dimensionKey?: string;
  readonly dimensionValue?: ChartFilterPrimitive;
}

/** Validation outcome for {@link validateDrilldownTarget}. */
export type DrilldownValidationResult =
  | { readonly allowed: true; readonly sanitizedRoute: string }
  | {
      readonly allowed: false;
      readonly reason:
        | "invalid_route"
        | "external_or_unsafe_url"
        | "disallowed_prefix"
        | "unauthorized";
    };

/** Datum inspection/selection token for Tier 4 ephemeral interactions. */
export interface ChartDatumReference {
  readonly seriesKey: string;
  readonly category: string;
  readonly value: number | null;
  readonly timestampUtc?: string;
}

/** Viewport brush/zoom bounds separate from semantic applied filters. */
export interface ChartViewportRange {
  readonly startIndex: number;
  readonly endIndex: number;
}

/**
 * Tier 4 — Ephemeral interaction state explicitly distinguishing
 * inspection, selection, viewport, applied semantic filter, and drilldown.
 */
export interface EphemeralInteractionState {
  readonly inspected: Readonly<{ widgetId: string; datum: ChartDatumReference }> | null;
  readonly selected: Readonly<Record<string, readonly ChartDatumReference[]>>;
  readonly viewport: Readonly<Record<string, ChartViewportRange | null>>;
  readonly appliedFilters: ChartFilterMap;
  readonly lastDrill: ChartDrillRequest | null;
}

/** Configuration for a cross-widget linked filter group. */
export interface LinkedGroupConfig {
  readonly groupId: string;
  readonly allowedDimensionKeys: readonly string[];
  readonly maxHops?: number;
}

/** Event dispatched through a linked-group filter channel. */
export interface LinkedFilterEvent {
  readonly groupId: string;
  readonly originWidgetId: string;
  readonly scopeKey: string;
  readonly dimensionKey: string;
  readonly value: ChartFilterPrimitive;
  readonly revision: number;
  readonly hopCount?: number;
  readonly visitedOrigins?: readonly string[];
}

/** Decision returned by {@link resolveLinkedGroupPropagation}. */
export type LinkedPropagationResult =
  | { readonly accepted: true; readonly nextEvent: LinkedFilterEvent }
  | {
      readonly accepted: false;
      readonly reason:
        | "scope_mismatch"
        | "unknown_group"
        | "disallowed_dimension"
        | "stale_revision"
        | "loop_prevented";
    };

const UNSAFE_PROTOCOL_RE = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i;

function hasControlOrBackslash(value: string): boolean {
  return value.includes("\\") || stripAsciiControlChars(value) !== value;
}

/** Builds a deterministic cache/isolation key for a locked security scope. */
export function createScopeKey(scope: LockedSecurityScope): string {
  return `${scope.tenantId.trim()}::${scope.branchId?.trim() || "*"}::${scope.actorId?.trim() || "*"}`;
}

/**
 * Validates any chart `Act` drilldown target against an internal TanStack Router
 * route prefix allowlist and optional permission check (open-redirect & XSS defense).
 */
export function validateDrilldownTarget(
  targetRoute: string,
  allowedRoutePrefixes: readonly string[],
  options?: {
    readonly requiredPermission?: string;
    readonly hasPermission?: (permission: string) => boolean;
  },
): DrilldownValidationResult {
  if (typeof targetRoute !== "string") {
    return { allowed: false, reason: "invalid_route" };
  }

  const trimmed = stripAsciiControlChars(targetRoute).trim();
  if (!trimmed || trimmed !== targetRoute.trim()) {
    return { allowed: false, reason: "external_or_unsafe_url" };
  }
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    UNSAFE_PROTOCOL_RE.test(trimmed) ||
    hasControlOrBackslash(trimmed)
  ) {
    return { allowed: false, reason: "external_or_unsafe_url" };
  }

  const pathPart = trimmed.split(/[?#]/, 1)[0] ?? "";
  let decodedPath: string;
  try {
    decodedPath = decodeURIComponent(pathPart);
  } catch {
    return { allowed: false, reason: "external_or_unsafe_url" };
  }

  if (
    decodedPath.includes("..") ||
    decodedPath.startsWith("//") ||
    hasControlOrBackslash(decodedPath) ||
    UNSAFE_PROTOCOL_RE.test(decodedPath)
  ) {
    return { allowed: false, reason: "external_or_unsafe_url" };
  }

  const matchesPrefix = allowedRoutePrefixes.some((prefix) => {
    if (!prefix.startsWith("/")) return false;
    const normalized = prefix.length > 1 && prefix.endsWith("/") ? prefix.slice(0, -1) : prefix;
    return decodedPath === normalized || decodedPath.startsWith(`${normalized}/`);
  });

  if (!matchesPrefix) {
    return { allowed: false, reason: "disallowed_prefix" };
  }

  if (options?.requiredPermission) {
    const allowed = options.hasPermission?.(options.requiredPermission) === true;
    if (!allowed) {
      return { allowed: false, reason: "unauthorized" };
    }
  }

  return { allowed: true, sanitizedRoute: trimmed };
}

/**
 * Pure linked-group propagation guard preventing cross-tenant stale links,
 * disallowed dimensions, stale revisions, and cyclic A -> B -> A ping-pong loops.
 */
export function resolveLinkedGroupPropagation(params: {
  readonly event: LinkedFilterEvent;
  readonly activeScopeKey: string;
  readonly groups: Readonly<Record<string, LinkedGroupConfig>>;
  readonly latestRevisionByGroup: Readonly<Record<string, number>>;
}): LinkedPropagationResult {
  const { event, activeScopeKey, groups, latestRevisionByGroup } = params;

  if (event.scopeKey !== activeScopeKey) {
    return { accepted: false, reason: "scope_mismatch" };
  }

  const group = groups[event.groupId];
  if (!group) {
    return { accepted: false, reason: "unknown_group" };
  }

  if (!group.allowedDimensionKeys.includes(event.dimensionKey)) {
    return { accepted: false, reason: "disallowed_dimension" };
  }

  const currentRev = latestRevisionByGroup[event.groupId] ?? 0;
  if (event.revision <= currentRev) {
    return { accepted: false, reason: "stale_revision" };
  }

  const visited = event.visitedOrigins ?? [];
  const maxHops = group.maxHops ?? 1;
  const nextHop = (event.hopCount ?? 0) + 1;

  if (visited.includes(event.originWidgetId) || nextHop > maxHops) {
    return { accepted: false, reason: "loop_prevented" };
  }

  return {
    accepted: true,
    nextEvent: {
      ...event,
      hopCount: nextHop,
      visitedOrigins: [...visited, event.originWidgetId],
    },
  };
}

interface ScopedStateSnapshot {
  readonly scopeKey: string;
  readonly globalFilters: ChartFilterMap;
  readonly localFilters: Readonly<Record<string, ChartFilterMap>>;
  readonly linkedFilters: Readonly<Record<string, ChartFilterMap>>;
  readonly latestRevisionByGroup: Readonly<Record<string, number>>;
  readonly ephemeral: EphemeralInteractionState;
}

function createEmptyScopedState(scopeKey: string): ScopedStateSnapshot {
  return {
    scopeKey,
    globalFilters: {},
    localFilters: {},
    linkedFilters: {},
    latestRevisionByGroup: {},
    ephemeral: {
      inspected: null,
      selected: {},
      viewport: {},
      appliedFilters: {},
      lastDrill: null,
    },
  };
}

export interface ChartInteractionContextValue {
  readonly lockedScope: LockedSecurityScope;
  readonly scopeKey: string;
  readonly globalFilters: ChartFilterMap;
  readonly localFilters: Readonly<Record<string, ChartFilterMap>>;
  readonly linkedFilters: Readonly<Record<string, ChartFilterMap>>;
  readonly ephemeral: EphemeralInteractionState;
  readonly setGlobalFilter: (key: string, value: ChartFilterPrimitive) => void;
  readonly setWidgetLocalFilter: (
    widgetId: string,
    key: string,
    value: ChartFilterPrimitive,
  ) => void;
  readonly setInspected: (widgetId: string, datum: ChartDatumReference | null) => void;
  readonly setSelected: (widgetId: string, data: readonly ChartDatumReference[]) => void;
  readonly setViewport: (widgetId: string, range: ChartViewportRange | null) => void;
  readonly applySemanticFilter: (key: string, value: ChartFilterPrimitive) => void;
  readonly propagateLinkedFilter: (
    input: Omit<LinkedFilterEvent, "scopeKey" | "revision"> & {
      readonly scopeKey?: string;
      readonly revision?: number;
    },
  ) => LinkedPropagationResult;
  readonly executeDrilldown: (request: ChartDrillRequest) => DrilldownValidationResult;
  readonly clearEphemeral: () => void;
}

const ChartInteractionContext = createContext<ChartInteractionContextValue | null>(null);

export interface ChartInteractionProviderProps {
  readonly lockedScope: LockedSecurityScope;
  readonly linkedGroups?: readonly LinkedGroupConfig[];
  readonly allowedRoutePrefixes?: readonly string[];
  readonly hasPermission?: (permission: string) => boolean;
  readonly onValidatedDrill?: (sanitizedRoute: string, request: ChartDrillRequest) => void;
  readonly children: React.ReactNode;
}

/**
 * Provides four-tier chart interaction state isolated per locked security scope.
 * Changing tenant, branch, or actor synchronously clears all lower tiers so stale
 * cross-tenant links, selections, and filters never leak across scope switches.
 */
export function ChartInteractionProvider({
  lockedScope,
  linkedGroups = [],
  allowedRoutePrefixes = [],
  hasPermission,
  onValidatedDrill,
  children,
}: ChartInteractionProviderProps) {
  const frozenScope = useMemo<LockedSecurityScope>(
    () =>
      Object.freeze({
        tenantId: lockedScope.tenantId,
        branchId: lockedScope.branchId ?? null,
        actorId: lockedScope.actorId ?? null,
      }),
    [lockedScope.tenantId, lockedScope.branchId, lockedScope.actorId],
  );
  const scopeKey = useMemo(() => createScopeKey(frozenScope), [frozenScope]);

  const groupMap = useMemo<Readonly<Record<string, LinkedGroupConfig>>>(() => {
    const map: Record<string, LinkedGroupConfig> = {};
    for (const g of linkedGroups) {
      map[g.groupId] = g;
    }
    return map;
  }, [linkedGroups]);

  const [rawState, setRawState] = useState<ScopedStateSnapshot>(() =>
    createEmptyScopedState(scopeKey),
  );
  const revisionCounterRef = useRef<Record<string, number>>({});
  const lastScopeRef = useRef(scopeKey);
  const activeScopeKeyRef = useRef(scopeKey);

  // Persist the cleared snapshot when `scopeKey` transitions so an A -> B -> A
  // round-trip with no writes in B never silently restores Scope A's stale state.
  if (rawState.scopeKey !== scopeKey) {
    setRawState(createEmptyScopedState(scopeKey));
  }

  useLayoutEffect(() => {
    activeScopeKeyRef.current = scopeKey;
    if (lastScopeRef.current !== scopeKey) {
      revisionCounterRef.current = {};
      lastScopeRef.current = scopeKey;
    }
  }, [scopeKey]);

  // Derive active snapshot synchronously so children never observe prior-tenant state.
  const activeState = rawState.scopeKey === scopeKey ? rawState : createEmptyScopedState(scopeKey);

  const updateScoped = useCallback(
    (updater: (prev: ScopedStateSnapshot) => ScopedStateSnapshot) => {
      setRawState((prev) => {
        // Ignore stale setters retained from an earlier scope so they can never
        // overwrite or wipe the active scope's snapshot.
        if (prev.scopeKey !== scopeKey) {
          return prev;
        }
        return updater(prev);
      });
    },
    [scopeKey],
  );

  const setGlobalFilter = useCallback(
    (key: string, value: ChartFilterPrimitive) => {
      updateScoped((prev) => ({
        ...prev,
        globalFilters: { ...prev.globalFilters, [key]: value },
      }));
    },
    [updateScoped],
  );

  const setWidgetLocalFilter = useCallback(
    (widgetId: string, key: string, value: ChartFilterPrimitive) => {
      updateScoped((prev) => ({
        ...prev,
        localFilters: {
          ...prev.localFilters,
          [widgetId]: { ...(prev.localFilters[widgetId] ?? {}), [key]: value },
        },
      }));
    },
    [updateScoped],
  );

  const setInspected = useCallback(
    (widgetId: string, datum: ChartDatumReference | null) => {
      updateScoped((prev) => ({
        ...prev,
        ephemeral: {
          ...prev.ephemeral,
          inspected: datum ? { widgetId, datum } : null,
        },
      }));
    },
    [updateScoped],
  );

  const setSelected = useCallback(
    (widgetId: string, data: readonly ChartDatumReference[]) => {
      updateScoped((prev) => ({
        ...prev,
        ephemeral: {
          ...prev.ephemeral,
          selected: { ...prev.ephemeral.selected, [widgetId]: data },
        },
      }));
    },
    [updateScoped],
  );

  const setViewport = useCallback(
    (widgetId: string, range: ChartViewportRange | null) => {
      updateScoped((prev) => ({
        ...prev,
        ephemeral: {
          ...prev.ephemeral,
          viewport: { ...prev.ephemeral.viewport, [widgetId]: range },
        },
      }));
    },
    [updateScoped],
  );

  const applySemanticFilter = useCallback(
    (key: string, value: ChartFilterPrimitive) => {
      updateScoped((prev) => ({
        ...prev,
        ephemeral: {
          ...prev.ephemeral,
          appliedFilters: { ...prev.ephemeral.appliedFilters, [key]: value },
        },
      }));
    },
    [updateScoped],
  );

  const propagateLinkedFilter = useCallback(
    (
      input: Omit<LinkedFilterEvent, "scopeKey" | "revision"> & {
        readonly scopeKey?: string;
        readonly revision?: number;
      },
    ): LinkedPropagationResult => {
      if (scopeKey !== activeScopeKeyRef.current) {
        return { accepted: false, reason: "scope_mismatch" };
      }

      if (lastScopeRef.current !== scopeKey) {
        revisionCounterRef.current = {};
        lastScopeRef.current = scopeKey;
      }

      const nextRev = input.revision ?? (revisionCounterRef.current[input.groupId] ?? 0) + 1;
      const result = resolveLinkedGroupPropagation({
        event: {
          ...input,
          scopeKey: input.scopeKey ?? scopeKey,
          revision: nextRev,
        },
        activeScopeKey: scopeKey,
        groups: groupMap,
        latestRevisionByGroup: revisionCounterRef.current,
      });

      if (result.accepted) {
        revisionCounterRef.current[input.groupId] = result.nextEvent.revision;
        updateScoped((prev) => ({
          ...prev,
          latestRevisionByGroup: {
            ...prev.latestRevisionByGroup,
            [result.nextEvent.groupId]: result.nextEvent.revision,
          },
          linkedFilters: {
            ...prev.linkedFilters,
            [result.nextEvent.groupId]: {
              ...(prev.linkedFilters[result.nextEvent.groupId] ?? {}),
              [result.nextEvent.dimensionKey]: result.nextEvent.value,
            },
          },
        }));
      }

      return result;
    },
    [groupMap, scopeKey, updateScoped],
  );

  const executeDrilldown = useCallback(
    (request: ChartDrillRequest): DrilldownValidationResult => {
      if (scopeKey !== activeScopeKeyRef.current) {
        return { allowed: false, reason: "unauthorized" };
      }
      const validation = validateDrilldownTarget(request.targetRoute, allowedRoutePrefixes, {
        requiredPermission: request.requiredPermission,
        hasPermission,
      });
      if (!validation.allowed) {
        return validation;
      }
      updateScoped((prev) => ({
        ...prev,
        ephemeral: { ...prev.ephemeral, lastDrill: request },
      }));
      onValidatedDrill?.(validation.sanitizedRoute, request);
      return validation;
    },
    [allowedRoutePrefixes, hasPermission, onValidatedDrill, scopeKey, updateScoped],
  );

  const clearEphemeral = useCallback(() => {
    updateScoped((prev) => ({
      ...prev,
      ephemeral: createEmptyScopedState(scopeKey).ephemeral,
    }));
  }, [scopeKey, updateScoped]);

  const value = useMemo<ChartInteractionContextValue>(
    () => ({
      lockedScope: frozenScope,
      scopeKey,
      globalFilters: activeState.globalFilters,
      localFilters: activeState.localFilters,
      linkedFilters: activeState.linkedFilters,
      ephemeral: activeState.ephemeral,
      setGlobalFilter,
      setWidgetLocalFilter,
      setInspected,
      setSelected,
      setViewport,
      applySemanticFilter,
      propagateLinkedFilter,
      executeDrilldown,
      clearEphemeral,
    }),
    [
      frozenScope,
      scopeKey,
      activeState.globalFilters,
      activeState.localFilters,
      activeState.linkedFilters,
      activeState.ephemeral,
      setGlobalFilter,
      setWidgetLocalFilter,
      setInspected,
      setSelected,
      setViewport,
      applySemanticFilter,
      propagateLinkedFilter,
      executeDrilldown,
      clearEphemeral,
    ],
  );

  return (
    <ChartInteractionContext.Provider value={value}>{children}</ChartInteractionContext.Provider>
  );
}

/** Reads the active four-tier {@link ChartInteractionContextValue}. */
export function useChartInteraction(): ChartInteractionContextValue {
  const ctx = useContext(ChartInteractionContext);
  if (!ctx) {
    throw new Error("useChartInteraction must be used within a <ChartInteractionProvider />");
  }
  return ctx;
}
