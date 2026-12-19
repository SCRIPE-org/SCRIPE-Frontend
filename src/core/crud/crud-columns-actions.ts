import type { PaginationInfo } from "@core/common/pagination";
import type { PermissionCode } from "@core/common/types/permissions";
import type { CrudColumnAlign, CrudColumnPriority } from "./types";

export type CrudViewMode = "Table" | "Kanban" | "CardGrid" | "Calendar" | "SplitPane";
export type CrudFormSurface = "Modal" | "FullPage" | "SlideOverDrawer" | "Wizard";

export type CrudLayoutPreset = "standard" | "operational-split";

/**
 * Configuration for table columns
 * @template TItem - The type of items being displayed
 */
export interface CrudColumn<TItem = any> {
  /** Unique key for the column (must match item property) */
  key: string;
  /** Display label for the column header */
  label: string;
  /** Whether the column supports sorting */
  sortable?: boolean;
  /** Custom width for the column, as a CSS length (e.g. "12rem", "120px"). */
  width?: string;
  /** Custom render function for the column content */
  render?: (value: any, item: TItem, index: number) => React.ReactNode;
  /** CSS classes for the column */
  className?: string;
  /** Whether the column is hidden on mobile */
  hideOnMobile?: boolean;
  /** Omit low-priority columns when `layoutPreset="operational-split"` narrows the desktop table pane */
  hideWhenSplit?: boolean;
  /** Pin column to the inline-start ('left') or inline-end ('right') edge of the scrollable table */
  pin?: "left" | "right" | "none";
  /**
   * Responsive priority tier, honored when `enableResponsiveColumns` is set on the
   * table: "core" columns always show, "secondary" auto-hide below a medium
   * width, and "detail" below a wide width. This is what stops 8–11-column
   * grids from clipping headers ("Targ" / "تار") on a ~1030px slot — the engine
   * hides the low-priority columns and re-surfaces them via the Columns menu.
   * Defaults to "core" (always visible) when omitted, so no existing column
   * changes behaviour.
   */
  priority?: CrudColumnPriority;
  /**
   * Logical text & header alignment (RTL-safe: `"start" | "center" | "end"`).
   * Defaults to `"end"` automatically when `numeric === true`, otherwise `"start"`.
   */
  align?: CrudColumnAlign;
  /**
   * Marks quantitative figures, currency, counts, or percentages.
   * Applies `TableHead variant="numeric"` & `TableCell variant="numeric"` (`tabular-nums`, `text-end` unless `align` overrides).
   */
  numeric?: boolean;
  /** Opt in/out of interactive column drag resizing when `enableColumnResizing` is active (default: `true`). */
  resizable?: boolean;
  /** Minimum column pixel width enforced by TanStack columnSizing and responsive fitting (default: `96`). */
  minWidth?: number;
  /** Maximum column pixel width clamp during resize interactions (default: `520`). */
  maxWidth?: number;
  /** Initial visibility state in uncontrolled mode (`true` hides column initially while keeping it in Columns menu). */
  defaultHidden?: boolean;
  /** Marks column as eligible in the unified toolbar `Group` selector. */
  groupable?: boolean;
  /** Optional canonical backend/FLS field key when `key` is a synthetic display ID. */
  fieldKey?: string;
  /** Whether the column may be included in CSV / clipboard exports (default: `true` when FLS-authorized). */
  exportable?: boolean;
  /** Optional scalar value extractor used during CSV / clipboard export instead of `item[col.key]`. */
  exportAccessor?: (item: TItem) => unknown;
  /** Allow interactive logical pin toggling in the Columns panel (default: `true`). */
  pinnable?: boolean;
}

/**
 * Configuration for individual row actions
 * @template TItem - The type of items the action operates on
 */
export interface CrudAction<TItem = any> {
  /** Display label for the action */
  label: string;
  /** Action handler function */
  onClick?: (item: TItem) => void | Promise<void>;
  /** Button variant styling */
  variant?: "default" | "ghost" | "destructive" | "outline" | "secondary";
  /** Additional CSS classes */
  className?: string;
  /** Icon to display with the action */
  icon?: React.ReactNode;
  /** Conditional display logic */
  show?: (item: TItem) => boolean;
  /** Permission required to show this action */
  requiredPermission?: PermissionCode;
  /** Confirmation dialog title (if confirmation needed) */
  confirmTitle?: string;
  /** Confirmation dialog description (supports {name} placeholder or item formatter) */
  confirmDescription?: string | ((item: TItem) => string);
  /** Confirmation dialog variant: destructive (red/trash), warning, info, or default (green/check) */
  confirmVariant?: "destructive" | "warning" | "info" | "default";
  /** Custom confirm button text (e.g. 'Confirm', 'Transfer', 'Restore') */
  confirmButtonText?: string;
  /** Whether the action is disabled */
  disabled?: (item: TItem) => boolean;
  /** Tooltip text for the action */
  tooltip?: string;
  /** Loading state for async actions */
  loading?: boolean;
  /**
   * Marks this as the row's EDIT action so `permissions.canUpdate` gates it.
   * Optional and additive — an action without it is never auto-hidden, so no
   * existing config changes behaviour by upgrading.
   */
  isEdit?: boolean;
  /** Identifies the existing details action regardless of the localized label. */
  isView?: boolean;
  /**
   * Marks this as the row's DELETE action so `permissions.canDelete` gates it.
   * An action whose `onClick` is the `handleDelete` passed into `getActions`
   * is detected automatically and does not need this flag.
   */
  isDelete?: boolean;
}

/**
 * Configuration for bulk actions (operate on multiple selected items)
 */
export interface BulkAction {
  /** Display label for the bulk action */
  label: string;
  /** Bulk action handler function */
  onClick: (selectedIds: string[]) => Promise<void>;
  /** Button variant styling */
  variant?: "default" | "outline" | "destructive" | "secondary";
  /** Additional CSS classes */
  className?: string;
  /** Confirmation dialog title */
  confirmTitle?: string;
  /** Confirmation dialog description (supports {count} placeholder) */
  confirmDescription?: string;
  /** Icon to display with the action */
  icon?: React.ReactNode;
  /** Minimum number of items required for the action */
  minItems?: number;
  /** Maximum number of items allowed for the action */
  maxItems?: number;
  /** Whether the action requires confirmation */
  requiresConfirmation?: boolean;
  /** Permission required to show this action */
  requiredPermission?: PermissionCode;
}

/**
 * Configuration for custom actions (always visible, operate on all items)
 */
export interface CustomAction {
  /** Display label for the custom action */
  label: string;
  /** Custom action handler function */
  onClick: () => Promise<void>;
  /** Button variant styling */
  variant?: "default" | "outline" | "destructive" | "secondary";
  /** Additional CSS classes */
  className?: string;
  /** Confirmation dialog title */
  confirmTitle?: string;
  /** Confirmation dialog description */
  confirmDescription?: string;
  /** Icon to display with the action */
  icon?: React.ReactNode;
  /** Whether the action is disabled */
  disabled?: boolean;
  /** Tooltip text for the action */
  tooltip?: string;
  /** Loading state for async actions */
  loading?: boolean;
  /** Permission required to show this action */
  requiredPermission?: PermissionCode;
}

/**
 * Permission configuration for CRUD operations
 * Supports both boolean flags and permission code strings
 */
export interface CrudPermissions {
  /** Permission to view/list items (if false, entire view is hidden) */
  canView?: boolean | PermissionCode;
  /** Permission to create new items */
  canCreate?: boolean | PermissionCode;
  /** Permission to update existing items */
  canUpdate?: boolean | PermissionCode;
  /** Permission to delete items */
  canDelete?: boolean | PermissionCode;
  /** Additional custom permissions */
  [key: string]: boolean | PermissionCode | undefined;
}

/**
 * Search configuration for the CRUD view
 */
export interface SearchConfig {
  /** Whether search is enabled */
  enabled?: boolean;
  /** Placeholder text for search input */
  placeholder?: string;
  /** Debounce delay in milliseconds */
  debounceMs?: number;
  /** Custom search handler */
  onSearch?: (term: string) => void;
}

/**
 * Pagination configuration for the CRUD view
 */
export interface PaginationConfig extends PaginationInfo {
  /** Page change handler */
  onPageChange?: (page: number) => void;
  /** Page size change handler */
  onPageSizeChange?: (pageSize: number) => void;
  /** Available page size options */
  pageSizeOptions?: number[];
}

/**
 * Configuration for an explicit Kanban column
 * @template TItem - The type of items displayed in the column
 */
export interface KanbanColumnConfig<TItem = any> {
  /** The value matching item[kanbanGroupField] */
  value: string;
  /** Display label for the column */
  label: string;
  /** Accent or badge color styling (e.g. 'border-nx-line bg-nx-surface text-nx-ink') */
  colorClass?: string;
  /** Semantic indicator dot CSS classes (e.g. 'bg-info', 'bg-nx-accent') */
  dotClass?: string;
  /** Header container styling overrides */
  headerClass?: string;
  /** Column container styling overrides */
  columnClass?: string;
  /** Column icon element */
  icon?: React.ReactNode;
  /** Column summary/aggregate render function (e.g. total pipeline value) */
  summary?: (items: TItem[]) => React.ReactNode;
}
