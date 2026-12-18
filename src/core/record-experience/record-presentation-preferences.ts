/**
 * Scoped Record Presentation Preferences & 4-Tier Binding Amendment A Resolver (`SCRIPE-820`).
 *
 * Implements Founder-approved `V07.1 S05 + Binding Amendment A` (`S05-DEC-01 / S05-DEC-06`):
 *  1. Four-tier precedence:
 *       `Registry override (if set & !== "inherit")`
 *       `> Global personal preference (if set & !== "adaptive")`
 *       `> Domain/workflow default`
 *       `> Adaptive system default`
 *  2. Every tier is constrained by domain capability allowlists, authorization, action type
 *     (`view` vs `edit`), measured container width, and overlay depth — NEVER mutating stored
 *     preferences on narrow fallback (`didMutatePreference: false`).
 *  3. Strict `(tenantId + actorId)` storage isolation with per-`registryKey` overrides that remain
 *     100% independent of Saved Views / Saved Filters (`CUST-062`).
 *  4. Structural Amendment A enforcement helper banning presentation-mode items from record menus.
 */

import {
  RECORD_EDIT_MODES,
  RECORD_VIEW_MODES,
  type GlobalEditPreference,
  type GlobalRecordDisplayPreferences,
  type GlobalViewPreference,
  type RecordActionDescriptor,
  type RecordDisplayPreferencesState,
  type RecordEditMode,
  type RecordExperienceCapability,
  type RecordFallbackReason,
  type RecordPresentationSource,
  type RecordViewMode,
  type RegistryEditOverride,
  type RegistryRecordDisplayOverride,
  type RegistryViewOverride,
  type ResolvedRecordPresentation,
} from "./types";

const STORAGE_PREFIX = "scripe:record-display:v1";
const DEFAULT_MIN_SPLIT_WIDTH = 940;
const DEFAULT_MIN_EXPANDED_ROW_WIDTH = 640;

const VALID_VIEW_SET = new Set<string>(RECORD_VIEW_MODES);
const VALID_EDIT_SET = new Set<string>(RECORD_EDIT_MODES);

/** Patterns strictly prohibited inside row/record/card/context/bulk action menus per Amendment A. */
const PROHIBITED_MODE_MENU_PATTERN =
  /\b(open\s+in\s+)?(full\s*page|side\s*sheet|split\s*view|expanded\s*row|dialog|modal\s+view)\b/i;

export const DEFAULT_GLOBAL_RECORD_PREFERENCES: GlobalRecordDisplayPreferences = {
  viewMode: "adaptive",
  editMode: "adaptive",
};

export const DEFAULT_REGISTRY_OVERRIDE: RegistryRecordDisplayOverride = {
  viewMode: "inherit",
  editMode: "inherit",
};

export function createDefaultRecordDisplayPreferences(): RecordDisplayPreferencesState {
  return {
    global: { ...DEFAULT_GLOBAL_RECORD_PREFERENCES },
    registries: {},
  };
}

export function isValidRecordViewMode(value: unknown): value is RecordViewMode {
  return typeof value === "string" && VALID_VIEW_SET.has(value);
}

export function isValidRecordEditMode(value: unknown): value is RecordEditMode {
  return typeof value === "string" && VALID_EDIT_SET.has(value);
}

export function sanitizeGlobalViewPreference(value: unknown): GlobalViewPreference {
  if (value === "adaptive") return "adaptive";
  return isValidRecordViewMode(value) ? value : "adaptive";
}

export function sanitizeGlobalEditPreference(value: unknown): GlobalEditPreference {
  if (value === "adaptive") return "adaptive";
  return isValidRecordEditMode(value) ? value : "adaptive";
}

export function sanitizeRegistryViewOverride(value: unknown): RegistryViewOverride {
  if (value === "inherit" || value === "adaptive") return value;
  return isValidRecordViewMode(value) ? value : "inherit";
}

export function sanitizeRegistryEditOverride(value: unknown): RegistryEditOverride {
  if (value === "inherit" || value === "adaptive") return value;
  return isValidRecordEditMode(value) ? value : "inherit";
}

export function sanitizeRecordDisplayPreferences(input: unknown): RecordDisplayPreferencesState {
  const fallback = createDefaultRecordDisplayPreferences();
  if (!input || typeof input !== "object") return fallback;

  const raw = input as Record<string, unknown>;
  const rawGlobal = (raw.global ?? {}) as Record<string, unknown>;
  const rawRegistries = (raw.registries ?? {}) as Record<string, unknown>;

  const registries: Record<string, RegistryRecordDisplayOverride> = {};
  for (const [key, val] of Object.entries(rawRegistries)) {
    const cleanKey = key.trim();
    if (!cleanKey || !val || typeof val !== "object") continue;
    const entry = val as Record<string, unknown>;
    const viewMode = sanitizeRegistryViewOverride(entry.viewMode);
    const editMode = sanitizeRegistryEditOverride(entry.editMode);
    if (viewMode !== "inherit" || editMode !== "inherit") {
      registries[cleanKey] = { viewMode, editMode };
    }
  }

  return {
    global: {
      viewMode: sanitizeGlobalViewPreference(rawGlobal.viewMode),
      editMode: sanitizeGlobalEditPreference(rawGlobal.editMode),
    },
    registries,
  };
}

export function buildRecordPreferencesStorageKey(
  tenantId: string | null | undefined,
  actorId: string | null | undefined,
): string {
  const safeTenant = tenantId && tenantId.trim().length > 0 ? tenantId.trim() : "platform";
  const safeActor = actorId && actorId.trim().length > 0 ? actorId.trim() : "anonymous";
  return `${STORAGE_PREFIX}:${safeTenant}::${safeActor}`;
}

export function readScopedRecordPreferences(
  tenantId: string | null | undefined,
  actorId: string | null | undefined,
): RecordDisplayPreferencesState {
  if (typeof window === "undefined") return createDefaultRecordDisplayPreferences();
  try {
    const raw = window.localStorage.getItem(buildRecordPreferencesStorageKey(tenantId, actorId));
    if (!raw) return createDefaultRecordDisplayPreferences();
    return sanitizeRecordDisplayPreferences(JSON.parse(raw));
  } catch {
    return createDefaultRecordDisplayPreferences();
  }
}

export function writeScopedRecordPreferences(
  tenantId: string | null | undefined,
  actorId: string | null | undefined,
  state: RecordDisplayPreferencesState,
): RecordDisplayPreferencesState {
  const sanitized = sanitizeRecordDisplayPreferences(state);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(
        buildRecordPreferencesStorageKey(tenantId, actorId),
        JSON.stringify(sanitized),
      );
    } catch {
      /* ignore storage quota or private-mode errors */
    }
  }
  return sanitized;
}

export function clearScopedRecordPreferences(
  tenantId: string | null | undefined,
  actorId: string | null | undefined,
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(buildRecordPreferencesStorageKey(tenantId, actorId));
  } catch {
    /* ignore */
  }
}

/**
 * Pure update helpers guaranteeing strict two-scope isolation:
 *  - `updateGlobalRecordPreferences` modifies ONLY `global` and leaves every registry override intact.
 *  - `updateRegistryRecordOverride` modifies ONLY `registries[registryKey]` and leaves `global` & sibling registries intact.
 *  - `resetRegistryOverride` clears ONLY `registries[registryKey]` back to `"inherit"` without mutating `global` or siblings.
 */
export function updateGlobalRecordPreferences(
  current: RecordDisplayPreferencesState,
  nextGlobal: Partial<GlobalRecordDisplayPreferences>,
): RecordDisplayPreferencesState {
  return sanitizeRecordDisplayPreferences({
    ...current,
    global: {
      viewMode: nextGlobal.viewMode ?? current.global.viewMode,
      editMode: nextGlobal.editMode ?? current.global.editMode,
    },
  });
}

export function updateRegistryRecordOverride(
  current: RecordDisplayPreferencesState,
  registryKey: string,
  nextOverride: Partial<RegistryRecordDisplayOverride>,
): RecordDisplayPreferencesState {
  const existing = current.registries[registryKey] ?? DEFAULT_REGISTRY_OVERRIDE;
  return sanitizeRecordDisplayPreferences({
    ...current,
    registries: {
      ...current.registries,
      [registryKey]: {
        viewMode: nextOverride.viewMode ?? existing.viewMode,
        editMode: nextOverride.editMode ?? existing.editMode,
      },
    },
  });
}

export function resetRegistryOverride(
  current: RecordDisplayPreferencesState,
  registryKey: string,
): RecordDisplayPreferencesState {
  if (!Object.prototype.hasOwnProperty.call(current.registries, registryKey)) {
    return current;
  }
  const rest = { ...current.registries };
  delete rest[registryKey];
  return {
    global: { ...current.global },
    registries: rest,
  };
}

function pickAdaptiveSystemViewDefault(
  capability: RecordExperienceCapability,
  containerWidth: number,
): RecordViewMode {
  const allowed = capability.allowedViewModes;
  if (allowed.length === 0) return "full_page";

  if (capability.complexity === "rich" && allowed.includes("full_page")) {
    return "full_page";
  }

  const minSplit = capability.minSplitWidth ?? DEFAULT_MIN_SPLIT_WIDTH;
  if (containerWidth >= minSplit && allowed.includes("side_sheet")) {
    return "side_sheet";
  }
  if (allowed.includes("side_sheet")) {
    return "side_sheet";
  }
  if (allowed.includes("full_page")) {
    return "full_page";
  }
  return allowed[0];
}

function pickAdaptiveSystemEditDefault(
  capability: RecordExperienceCapability,
  containerWidth: number,
): RecordEditMode {
  const allowed = capability.allowedEditModes;
  if (allowed.length === 0) return "full_page";

  if (capability.complexity === "rich" && allowed.includes("full_page")) {
    return "full_page";
  }
  if (containerWidth < 640 && allowed.includes("side_sheet")) {
    return "side_sheet";
  }
  if (allowed.includes("side_sheet")) {
    return "side_sheet";
  }
  if (allowed.includes("full_page")) {
    return "full_page";
  }
  return allowed[0];
}

function pickWidthSafeViewFallback(
  allowed: readonly RecordViewMode[],
  containerWidth: number,
  minSplit: number,
  minExpanded: number,
): RecordViewMode {
  const widthEligible = allowed.filter((mode) => {
    if (mode === "split_view") return containerWidth >= minSplit;
    if (mode === "expanded_row") return containerWidth >= minExpanded;
    return true;
  });
  if (widthEligible.includes("side_sheet")) return "side_sheet";
  if (widthEligible.includes("full_page")) return "full_page";
  if (widthEligible.includes("dialog")) return "dialog";
  return widthEligible[0] ?? allowed[0] ?? "full_page";
}

export interface ResolveRecordPresentationOptions {
  capability: RecordExperienceCapability;
  preferences: RecordDisplayPreferencesState;
  /** Measured host container width in pixels (via ResizeObserver or viewport fallback). */
  containerWidth: number;
  /** Set `true` when entered via a canonical `[id]` deep link — always resolves `full_page` without mutating prefs. */
  isCanonicalDeepLink?: boolean;
  /** Current overlay nesting depth (0 = base surface, 1 = inside 1 sheet, >=2 forces full_page escalation). */
  overlayDepth?: number;
}

/**
 * Resolves the effective **View** presentation mode using the binding 4-tier Amendment A matrix.
 * Never mutates `preferences`.
 */
export function resolveRecordViewPresentation(
  options: ResolveRecordPresentationOptions,
): ResolvedRecordPresentation<RecordViewMode> {
  const {
    capability,
    preferences,
    containerWidth,
    isCanonicalDeepLink = false,
    overlayDepth = 0,
  } = options;

  if (isCanonicalDeepLink) {
    return {
      mode: "full_page",
      requestedMode: "full_page",
      source: "canonical_deep_link",
      didFallback: false,
      fallbackReason: null,
      didMutatePreference: false,
    };
  }

  const allowed =
    capability.allowedViewModes.length > 0 ? capability.allowedViewModes : (["full_page"] as const);
  const registryOverride = preferences.registries[capability.registryKey]?.viewMode ?? "inherit";
  const globalPref = preferences.global.viewMode;

  let candidate: RecordViewMode;
  let source: RecordPresentationSource;

  if (registryOverride !== "inherit") {
    if (registryOverride === "adaptive") {
      candidate = pickAdaptiveSystemViewDefault(capability, containerWidth);
      source = "adaptive_default";
    } else {
      candidate = registryOverride;
      source = "registry_override";
    }
  } else if (globalPref !== "adaptive") {
    candidate = globalPref;
    source = "global_preference";
  } else if (capability.domainDefaultView && allowed.includes(capability.domainDefaultView)) {
    candidate = capability.domainDefaultView;
    source = "domain_default";
  } else {
    candidate = pickAdaptiveSystemViewDefault(capability, containerWidth);
    source = "adaptive_default";
  }

  const requestedMode = candidate;
  let effectiveMode = candidate;
  let didFallback = false;
  let fallbackReason: RecordFallbackReason | null = null;

  // Constraint 1: Domain capability allowlist clamping
  if (!allowed.includes(effectiveMode)) {
    effectiveMode = allowed.includes(capability.domainDefaultView)
      ? capability.domainDefaultView
      : pickAdaptiveSystemViewDefault(capability, containerWidth);
    didFallback = true;
    fallbackReason = "unsupported_mode_clamped";
  }

  // Constraint 2: Bounded overlay nesting (max 1 sheet + 1 dialog; deeper escalates to full_page)
  if (overlayDepth >= 2 && effectiveMode !== "full_page" && allowed.includes("full_page")) {
    effectiveMode = "full_page";
    didFallback = true;
    fallbackReason = "overlay_depth_limit";
  }

  // Constraint 3: Live host container width (non-stacking split fallback & narrow expanded-row fallback)
  const minSplit = capability.minSplitWidth ?? DEFAULT_MIN_SPLIT_WIDTH;
  const minExpanded = capability.minExpandedRowWidth ?? DEFAULT_MIN_EXPANDED_ROW_WIDTH;
  if (effectiveMode === "split_view" && containerWidth < minSplit) {
    effectiveMode = pickWidthSafeViewFallback(allowed, containerWidth, minSplit, minExpanded);
    didFallback = true;
    fallbackReason = "narrow_container_split";
    source = "responsive_fallback";
  }

  if (effectiveMode === "expanded_row" && containerWidth < minExpanded) {
    effectiveMode = pickWidthSafeViewFallback(allowed, containerWidth, minSplit, minExpanded);
    didFallback = true;
    fallbackReason = "narrow_container_expanded";
    source = "responsive_fallback";
  }

  return {
    mode: effectiveMode,
    requestedMode,
    source,
    didFallback,
    fallbackReason,
    didMutatePreference: false,
  };
}

/**
 * Resolves the effective **Edit** presentation mode using the binding 4-tier Amendment A matrix.
 * Independent of View preference; never mutates `preferences`.
 */
export function resolveRecordEditPresentation(
  options: ResolveRecordPresentationOptions,
): ResolvedRecordPresentation<RecordEditMode> {
  const {
    capability,
    preferences,
    containerWidth,
    isCanonicalDeepLink = false,
    overlayDepth = 0,
  } = options;

  if (isCanonicalDeepLink) {
    return {
      mode: "full_page",
      requestedMode: "full_page",
      source: "canonical_deep_link",
      didFallback: false,
      fallbackReason: null,
      didMutatePreference: false,
    };
  }

  const allowed =
    capability.allowedEditModes.length > 0 ? capability.allowedEditModes : (["full_page"] as const);
  const registryOverride = preferences.registries[capability.registryKey]?.editMode ?? "inherit";
  const globalPref = preferences.global.editMode;

  let candidate: RecordEditMode;
  let source: RecordPresentationSource;

  if (registryOverride !== "inherit") {
    if (registryOverride === "adaptive") {
      candidate = pickAdaptiveSystemEditDefault(capability, containerWidth);
      source = "adaptive_default";
    } else {
      candidate = registryOverride;
      source = "registry_override";
    }
  } else if (globalPref !== "adaptive") {
    candidate = globalPref;
    source = "global_preference";
  } else if (capability.domainDefaultEdit && allowed.includes(capability.domainDefaultEdit)) {
    candidate = capability.domainDefaultEdit;
    source = "domain_default";
  } else {
    candidate = pickAdaptiveSystemEditDefault(capability, containerWidth);
    source = "adaptive_default";
  }

  const requestedMode = candidate;
  let effectiveMode = candidate;
  let didFallback = false;
  let fallbackReason: RecordFallbackReason | null = null;

  if (!allowed.includes(effectiveMode)) {
    effectiveMode = allowed.includes(capability.domainDefaultEdit)
      ? capability.domainDefaultEdit
      : pickAdaptiveSystemEditDefault(capability, containerWidth);
    didFallback = true;
    fallbackReason = "unsupported_mode_clamped";
  }

  if (overlayDepth >= 2 && effectiveMode !== "full_page" && allowed.includes("full_page")) {
    effectiveMode = "full_page";
    didFallback = true;
    fallbackReason = "overlay_depth_limit";
  }

  return {
    mode: effectiveMode,
    requestedMode,
    source,
    didFallback,
    fallbackReason,
    didMutatePreference: false,
  };
}

/**
 * Binding Amendment A runtime guard:
 *  - Strips unauthorized (`authorized === false`) actions completely from the DOM.
 *  - Strips any prohibited presentation-mode choice (`Full Page`, `Side Sheet`, `Split View`,
 *    `Expanded Row`, `Dialog`) from routine row/record/card/context/bulk action menus.
 *  - Deduplicates semantic `view-details` (max 1) and `edit` (max 1) actions.
 */
export function isProhibitedPresentationModeAction(label: string, id?: string): boolean {
  return (
    PROHIBITED_MODE_MENU_PATTERN.test(label) ||
    (typeof id === "string" && PROHIBITED_MODE_MENU_PATTERN.test(id.replace(/[_-]/g, " ")))
  );
}

export function sanitizeAmendmentAActions<TRecord>(
  actions: readonly RecordActionDescriptor<TRecord>[],
): RecordActionDescriptor<TRecord>[] {
  const result: RecordActionDescriptor<TRecord>[] = [];
  let hasView = false;
  let hasEdit = false;

  for (const action of actions) {
    if (action.authorized === false) continue;
    if (isProhibitedPresentationModeAction(action.label, action.id)) continue;

    if (action.kind === "view-details") {
      if (hasView) continue;
      hasView = true;
    } else if (action.kind === "edit") {
      if (hasEdit) continue;
      hasEdit = true;
    }

    result.push(action);
  }

  return result;
}
