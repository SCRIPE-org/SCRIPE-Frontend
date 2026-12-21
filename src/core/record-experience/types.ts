/**
 * Canonical types for SCRIPE Adaptive Record Experience (`SCRIPE-820` / `V07.1 S05 + Amendment A`).
 *
 * Governs:
 *  - Four-tier presentation resolution (`Registry override > Global preference > Domain default > Adaptive default`)
 *  - Two-scope personalization ownership (Global `My Account` vs per-registry `Table preferences`)
 *  - Binding Amendment A semantic record action contracts (ZERO presentation-mode choices in record menus)
 *  - Composable Record Detail sections & Universal Form Lifecycle / Concurrency conflict snapshots
 */

export const RECORD_VIEW_MODES = [
  "full_page",
  "side_sheet",
  "split_view",
  "expanded_row",
  "dialog",
] as const;

export type RecordViewMode = (typeof RECORD_VIEW_MODES)[number];

export const RECORD_EDIT_MODES = ["full_page", "side_sheet", "dialog"] as const;

export type RecordEditMode = (typeof RECORD_EDIT_MODES)[number];

export type GlobalViewPreference = "adaptive" | RecordViewMode;
export type GlobalEditPreference = "adaptive" | RecordEditMode;

export type RegistryViewOverride = "inherit" | GlobalViewPreference;
export type RegistryEditOverride = "inherit" | GlobalEditPreference;

export interface GlobalRecordDisplayPreferences {
  viewMode: GlobalViewPreference;
  editMode: GlobalEditPreference;
}

export interface RegistryRecordDisplayOverride {
  viewMode: RegistryViewOverride;
  editMode: RegistryEditOverride;
}

export interface RecordDisplayPreferencesState {
  global: GlobalRecordDisplayPreferences;
  registries: Record<string, RegistryRecordDisplayOverride>;
}

export type RecordComplexity = "simple" | "standard" | "rich";

export interface RecordExperienceCapability {
  /** Stable, explicit registry identifier (e.g. `"identity.customer-accounts"`, `"crm.leads"`). */
  registryKey: string;
  /** Domain-supported presentation hosts for viewing a record. */
  allowedViewModes: readonly RecordViewMode[];
  /** Domain-supported presentation hosts for editing a record. */
  allowedEditModes: readonly RecordEditMode[];
  /** Domain/workflow default when neither registry nor global preference is set. */
  domainDefaultView: RecordViewMode;
  /** Domain/workflow default for editing when neither registry nor global preference is set. */
  domainDefaultEdit: RecordEditMode;
  /** Complexity hint used by Tier-4 adaptive system default. */
  complexity?: RecordComplexity;
  /** Minimum host container width (px) required for `split_view`. Defaults to `940`. */
  minSplitWidth?: number;
  /** Minimum host container width (px) required for `expanded_row`. Defaults to `640`. */
  minExpandedRowWidth?: number;
  /** Optional canonical full-page route generator for deep links & full-page handoff. */
  getCanonicalHref?: (recordId: string) => string;
}

export type RecordPresentationSource =
  | "registry_override"
  | "global_preference"
  | "domain_default"
  | "adaptive_default"
  | "canonical_deep_link"
  | "responsive_fallback";

export type RecordFallbackReason =
  | "narrow_container_split"
  | "narrow_container_expanded"
  | "unsupported_mode_clamped"
  | "overlay_depth_limit"
  | "reduced_motion_preference";

export interface ResolvedRecordPresentation<TMode extends RecordViewMode | RecordEditMode> {
  /** Effective host mode to render right now. */
  mode: TMode;
  /** Requested mode prior to responsive/capability clamping (for telemetry & tooltips). */
  requestedMode: TMode;
  /** Which tier of the 4-tier Amendment A precedence matrix produced the decision. */
  source: RecordPresentationSource;
  /** Whether live container width, overlay depth, or capability clamped the mode. */
  didFallback: boolean;
  /** Non-mutating reason when `didFallback === true`. */
  fallbackReason: RecordFallbackReason | null;
  /** Invariant marker: responsive/capability fallback NEVER mutates persisted preferences. */
  readonly didMutatePreference: false;
}

/**
 * Binding Amendment A (`S05-DEC-01 / S05-DEC-06`) semantic action taxonomy.
 * Presentation modes (`full_page`, `side_sheet`, `split_view`, `expanded_row`, `dialog`)
 * are strictly prohibited inside row/record/card/context/bulk action menus.
 */
export type RecordActionKind = "view-details" | "edit" | "workflow" | "utility" | "destructive";

export interface RecordActionDescriptor<TRecord = unknown> {
  id: string;
  label: string;
  kind: RecordActionKind;
  /** Lucide icon name (semantic mapping: `Eye` for view-details, `Pencil` for edit). */
  icon?: string;
  /** Marks the single primary workflow CTA on an inline action bar (`<= 1` per bar). */
  primary?: boolean;
  /** Authorization gate: `false` omits the action from the DOM (never renders a disabled teaser). */
  authorized?: boolean;
  /** Record-state eligibility: `false` renders disabled with `ineligibleReason` via `aria-describedby`. */
  eligible?: boolean;
  /** Localized non-disclosing explanation shown when `eligible === false`. */
  ineligibleReason?: string;
  /** Requires accessible `@core/ui/confirmation-dialog` confirmation before executing. */
  requiresConfirmation?: boolean;
  confirmationTitle?: string;
  confirmationDescription?: string;
  onExecute: (record: TRecord) => void | Promise<void>;
}

export type RecordSectionStatus = "loading" | "ready" | "empty" | "error" | "denied";

export interface RecordSectionDescriptor {
  id: string;
  title: string;
  description?: string;
  /** Mandatory or permission-locked sections can NEVER be hidden by user preference. */
  mandatory?: boolean;
  /** Optional grouping tab (`"overview" | "related" | "documents" | "activity"` or domain tab). */
  tab?: string;
  /** Optional localized display label for domain-specific tabs (keeps `tab` ID stable). */
  tabLabel?: string;
  status: RecordSectionStatus;
  errorMessage?: string;
  emptyMessage?: string;
  deniedMessage?: string;
  onRetry?: () => void;
  content: React.ReactNode;
}

export interface RecordSectionPreferences {
  collapsedIds: string[];
  hiddenOptionalIds: string[];
  sectionOrder: string[];
  defaultTab?: string;
}

export type FormLifecycleStatus =
  | "idle"
  | "editing"
  | "validating"
  | "submitting"
  | "conflict"
  | "error"
  | "saved"
  | "offline";

export interface FormConflictFieldDiff {
  field: string;
  label: string;
  previousValue: string;
  serverValue: string;
  draftValue: string;
}

export interface FormConflictSnapshot {
  rowVersion?: string | null;
  message?: string;
  diffs: FormConflictFieldDiff[];
}
