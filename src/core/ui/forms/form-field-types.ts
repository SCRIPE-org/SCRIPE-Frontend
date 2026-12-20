import type { PasswordPolicyModel } from "@core/common/password-policy";
import type { PermissionCode } from "@core/common/types/permissions";
/**
 * Field option for select, radio, and other choice-based inputs
 */
export interface FieldOption {
  /** The value of the option (submitted to backend) */
  value: string;
  /** The display label for the option */
  label: string;
  /** Whether this option is disabled */
  disabled?: boolean;
  /** Nested options for hierarchical structures (e.g., tree selects) */
  children?: FieldOption[];
  /** Unique key for deduplication when value may change between API calls */
  uniqueKey?: string;
  /** Optional group key for grouped searchable comboboxes */
  groupKey?: string;
  /** Optional localized group heading for grouped searchable comboboxes */
  groupLabel?: string;
  /** Optional display prefix before `<bdi>` path segments */
  displayPrefix?: string;
  /** Optional ordered path segments wrapped in `<bdi>` for RTL safety */
  pathSegments?: string[];
  /** Optional route path metadata for search matching & display hint */
  route?: string | null;
  /** True when option represents a persisted legacy/unavailable target */
  isUnavailable?: boolean;
}

/**
 * Configuration object for form fields
 *
 * Defines the structure and behavior of individual form fields,
 * including validation, styling, and conditional logic.
 */
export interface FieldConfig {
  name: string;
  label?: string; // Optional for hidden fields
  type:
    | "text"
    | "password"
    | "email"
    | "number"
    // The extension owns these six controls. Duration uses minutes, including zero.
    | "currency"
    | "duration"
    | "entity-reference"
    | "media-file"
    | "media-image"
    | "rich-text" // Extension HTML envelope. The core richtext field takes a string.
    | "phone"
    | "tel"
    | "url"
    | "textarea"
    | "bilingual-options"
    | "richtext"
    | "select"
    | "searchable-select"
    | "grouped-select"
    | "server-select"
    | "multi-select"
    | "tree"
    | "switch"
    | "checkbox"
    | "radio"
    | "slider"
    | "range"
    | "hidden"
    | "date"
    | "datetime"
    | "datetime-local"
    | "time"
    | "month"
    | "week"
    | "color"
    | "file"
    | "image";
  placeholder?: string;
  searchPlaceholder?: string; // For searchable selects
  defaultCountry?: string; // For phone/tel inputs (ISO country code e.g. "EG", "SA", "US")
  required?: boolean | ((formData: Record<string, any>) => boolean);
  options?: FieldOption[];
  treeData?: FieldOption[]; // For tree select type
  defaultValue?: any;
  // Input specific options
  min?: number | string; // For number, date, range inputs
  max?: number | string; // For number, date, range inputs
  step?: number | string; // For number, range inputs
  /**
   * For "bilingual-options": the form key holding the SECOND (Arabic) newline-separated list. The
   * control edits both halves together and writes both keys, because the two are positionally
   * aligned and editing one without the other would misalign every option after the edit.
   */
  pairedName?: string;
  rows?: number; // For textarea
  cols?: number; // For textarea
  /** For "bilingual-options": the "add another option" button's label. */
  addLabel?: string;
  /** For "bilingual-options": the per-row remove button's accessible label. */
  removeLabel?: string;
  /** For "bilingual-options": the hint shown when no options exist yet. */
  emptyHint?: string;
  /**
   * For "entity-reference": the entity type the field's DEFINITION is pinned to, i.e. what the
   * picker should offer. Absent/null means the definition does not say, which is a real state (an
   * unpinned EntityReference accepts any registered entity type, so there is no single answer) and
   * not merely an unwired one.
   *
   * A CARRIER ONLY — this component never reads it, and still does not: the whole `field` is handed
   * to `CustomFieldsExtensionApi.FieldControl` (or to renderCustomFieldControl.tsx at the 8
   * hand-wired sites), and the pin is read there, because the control needs the CustomFields module
   * and `core` must not import from `src/modules/*` — see the `"entity-reference"` member's own
   * comment above. Passing `field` whole rather than unpacked scalars is exactly what keeps this
   * carrier working without a new prop on the extension contract.
   * The field travels here rather than in a module-side side-channel because `FieldConfig[]` IS the
   * boundary type the extension hands across that line; a parallel map keyed by field name would
   * have to be threaded through every one of the nine consumer sites separately.
   *
   * NOT consulted by `isRequiredFieldEmpty`, on purpose: whether a reference is filled is a question
   * about the VALUE's two pieces, and a pin says nothing about whether the user picked anything.
   */
  referenceTargetEntityTypeKey?: string | null;
  accept?: string; // For file inputs and image uploader
  multiple?: boolean; // For file inputs and multi-select
  // Image uploader specific options
  maxSize?: number; // Max file size in bytes (default: 5MB)
  showPreview?: boolean; // Whether to show image preview (default: true)
  aspectRatio?: string; // e.g., "16/9", "1/1"
  // Searchable select specific options
  searchType?: "client" | "server";
  onServerSearch?: (query: string) => Promise<FieldOption[]>;
  searchEndpoint?: string;
  debounceMs?: number;
  allowClear?: boolean;
  noResultsText?: string;
  searchingText?: string;
  // Dynamic field behavior
  dependsOn?: string; // Field name this field depends on
  isVisible?: (formData: Record<string, any>) => boolean; // Function to determine visibility
  onChange?: (value: any, formData: Record<string, any>) => void | Record<string, any>; // Callback when field value changes, can return object to update multiple fields
  loading?: boolean; // Show loading state
  disabled?: boolean | ((formData: Record<string, any>) => boolean); // Disable field statically or based on formData
  // Validation
  pattern?: string; // For text inputs
  patternError?: string; // Custom error message when pattern fails
  minLength?: number; // For text inputs
  maxLength?: number; // For text inputs
  // Policy-driven password support (used by Admin creation & security forms)
  passwordPolicy?: PasswordPolicyModel | null;
  passwordPolicyLoading?: boolean;
  passwordPolicyError?: string | null;
  onRetryPasswordPolicy?: () => void;
  // Permissions
  requiredPermission?: PermissionCode;
  requiredPermissions?: PermissionCode[];
  // Helper/description text (shown below the field)
  description?: string;
  // Browser autocomplete & password manager control
  autoComplete?: string;
  // Section layout (absent on every field = current flat single-column behaviour)
  sectionLabelKey?: string; // Optional translation for the stable section identifier
  section?: string; // Title of the hairline-ruled group; consecutive fields with the same section are grouped
  colSpan?: 1 | 2; // Width in the two-column section grid; any colSpan in a group switches it to sm:grid-cols-2
}
