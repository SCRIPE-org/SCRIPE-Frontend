/* eslint-disable @typescript-eslint/no-explicit-any, react-hooks/exhaustive-deps, unused-imports/no-unused-vars */
/**
 * GenericCrudView - A fully generic, reusable CRUD component
 *
 * This component provides a complete CRUD interface with the following features:
 * - Automatic table generation with sorting and pagination
 * - Generic form handling for create/edit operations
 * - Flexible action system (individual, bulk, and custom actions)
 * - Confirmation dialogs with localization support
 * - Error handling and loading states
 * - Responsive design with mobile support
 * - Full accessibility compliance
 *
 * @author Seif
 * @version 2.0.0
 * @since 1.0.0
 */
"use client";

import * as NextNavigation from "@core/routing/navigation";
import { Button } from "@core/ui/button";
import { Badge } from "@core/ui/badge";
import { Input } from "@core/ui/input";
import { downloadBlobFile } from "@core/common/file-download";
import { Card } from "@core/ui/card";
import { Alert, AlertDescription } from "@core/ui/alert";
import { DetailSheet, DetailSheetHeader, DetailSheetBody } from "@core/ui/detail-sheet";
import { StatGrid, type StatGridItem, type StatGridProps } from "@core/ui/stat-card";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@core/ui/dropdown-menu";
import {
  CrudStatusTabs,
  type CrudStatusTabItem,
  type CrudStatusTabTone,
  type CrudStatusTabVariant,
} from "./crud-status-tabs";
import { CrudDetailDrawer } from "./crud-detail-drawer";
import type {
  CrudColumnPriority,
  CrudColumnAlign,
  CrudTableDensity,
  CrudSavedView,
  CrudDetailDrawerHelpers,
  CrudSortDirection,
} from "../types";
import { GenericModal } from "./generic-modal";
import { DataExchangeToolbarActions, type DataExchangeFeatureConfig } from "@core/data-exchange";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@core/ui/dialog";
import { GenericForm, FieldConfig } from "@core/ui/forms/generic-form";
import { LoadingRegion, QueryUiStateFrame } from "@core/ui/loading-region";
import { Skeleton } from "@core/ui/skeleton";
import { FormSkeleton, KanbanSkeleton, KpiRowSkeleton } from "@core/ui/skeleton-composites";
import { ErrorMessage } from "@core/ui/error-message";
import { EmptyState } from "@core/ui/empty-state";
import { PageHeader } from "@core/ui/page-header";
import { ConfirmationDialog } from "@core/ui/confirmation-dialog";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@core/ui/tooltip";
import { useConfirmedAction } from "@core/hooks/use-confirmed-action";
import { extractDeleteErrorMessage } from "@core/hooks/use-enhanced-delete";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { isSudoCancelledError } from "@core/store/useSudoStore";
import { useSettings } from "@core/providers/settings-provider";
import { cn, resolveIntlLocale } from "@core/common/utils";
import { isCommandSearchShortcut } from "@core/common/keyboard-shortcuts";
import type { PaginationInfo } from "@core/common/pagination";
import { useCrudI18n } from "../hooks/useCrudI18n";
import { useCallback, useMemo, memo, useEffect, useState, useRef, isValidElement } from "react";
import {
  Users,
  Sliders,
  ListTodo,
  Activity,
  ShieldCheck,
  Key,
  FileText,
  Inbox,
  Lock,
  LayoutGrid,
  Columns3,
  Calendar as CalendarIcon,
  PanelLeft,
  Table2,
  Download,
  Upload,
  Printer,
  AlertCircle,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  Plus,
  Bookmark,
  Search,
  BarChart3,
  Settings2,
  Check,
  X,
  MoreHorizontal,
  Pencil,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { usePermission } from "@core/hooks/use-permission";
import { usePermissions } from "@core/hooks/use-permissions";
import { useIsFieldRestricted } from "@core/hooks/use-restricted-fields";
import type { PermissionCode } from "@core/common/types/permissions";
import {
  useCustomFieldsFormFields,
  useCustomFieldColumns,
  decodeCustomFieldName,
  getCustomFieldsExtension,
} from "@core/crud/customFieldsExtension";
import {
  GenericWorkflowKanban,
  type WorkflowKanbanConfig,
  type WorkflowKanbanStageConfig,
  type DropEvaluationResult,
  type DropState,
  type CardDensity,
  type SwimlaneMode,
} from "../kanban";
import {
  CrudCardGridSection,
  CrudSplitPaneSection,
  CrudCalendarSection,
  type CrudCalendarLayout,
} from "../views";
import {
  TanStackCrudTable,
  buildAuthorizedDataGridExport,
  createDataGridFieldRestrictionChecker,
  isDataGridColumnRestricted,
  isPresentationModeMenuAction,
  type DataGridBulkAction,
  type TanStackCrudTableProps,
  type TanStackCrudTablePagination,
} from "../table";
import {
  RecordDisplayPreferencesPanel,
  RecordExperienceHost,
  useSyncedRecordDisplayPreferences,
  type RecordEditMode,
  type RecordExperienceCapability,
  type RecordHostIntent,
  type RecordViewMode,
} from "@core/record-experience";

export type {
  WorkflowKanbanConfig,
  WorkflowKanbanStageConfig,
  DropEvaluationResult,
  DropState,
  CardDensity,
  SwimlaneMode,
  CrudCalendarLayout,
  CrudStatusTabItem,
  CrudStatusTabTone,
  CrudStatusTabVariant,
  CrudColumnPriority,
  CrudColumnAlign,
  CrudTableDensity,
  CrudSavedView,
  CrudDetailDrawerHelpers,
  CrudSortDirection,
  StatGridItem,
  StatGridProps,
  TanStackCrudTableProps,
  TanStackCrudTablePagination,
};
export {
  GenericWorkflowKanban,
  TanStackCrudTable,
  CrudStatusTabs,
  CrudDetailDrawer,
  CrudCardGridSection,
  CrudSplitPaneSection,
  CrudCalendarSection,
};

function resolveNextPathnameHook(): (() => string | null) | null {
  try {
    const candidate = (NextNavigation as { usePathname?: () => string | null }).usePathname;
    return typeof candidate === "function" ? candidate : null;
  } catch {
    return null;
  }
}

const useResolvedPathname: () => string | null =
  resolveNextPathnameHook() ??
  (() => (typeof window !== "undefined" ? window.location.pathname : null));

function resolveNextRouterHook(): (() => { push?: (href: string) => void } | null) | null {
  try {
    const candidate = (NextNavigation as { useRouter?: () => { push?: (href: string) => void } })
      .useRouter;
    return typeof candidate === "function" ? candidate : null;
  } catch {
    return null;
  }
}

const useResolvedRouter: () => { push?: (href: string) => void } | null =
  resolveNextRouterHook() ?? (() => null);

function useSafeOptionalRouter(): { push?: (href: string) => void } | null {
  try {
    return useResolvedRouter();
  } catch {
    return null;
  }
}

/**
 * Derives a stable DataGrid persistence identifier from explicit `tableId` or
 * the active route pathname and entity/title label.
 */
export function resolveCrudTableId(options: {
  tableId?: string;
  pathname?: string | null;
  entityName?: string;
  title?: string;
}): string {
  if (options.tableId) {
    return options.tableId;
  }
  const pathPart = options.pathname ?? "";
  const entityPart = options.entityName || options.title || "default";
  return `${pathPart}:${entityPart}`;
}

/* ========================================
 * TYPE DEFINITIONS & INTERFACES
 * ======================================== */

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

/**
 * Main configuration interface for the GenericCrudView
 * @template TItem - The type of items being managed
 */
/** Opt-in config wiring `GenericCrudView` to `RecordExperienceHost` and scoped Table Preferences. */
export interface CrudRecordExperienceConfig<TItem = any> {
  /** Stable explicit registry key (`e.g. "crm.leads"`, `"identity.customer-accounts"`). */
  registryKey: string;
  /** Localized label shown inside the Table Preferences Record display sheet. */
  registryLabel?: string;
  /** Optional capability allowlists / defaults override. */
  capability?: Partial<RecordExperienceCapability>;
  /** Full-page route navigation callback used when resolved mode is `full_page`. */
  onNavigateFullPage?: (item: TItem, href: string | null) => void;
  /** Optional deterministic container width override for responsive testing. */
  containerWidthOverride?: number;
}

export interface CrudConfig<TItem = any> {
  /* ========================================
   * PAGE CONFIGURATION
   * ======================================== */
  /** Translation key for the page title */
  titleKey: string;
  /** Translation key for the page subtitle */
  subtitleKey: string;
  /** Custom subtitle text (overrides subtitleKey) */
  customSubtitle?: string;
  /** Stable domain entity name used when deriving automatic `tableId` persistence keys */
  entityName?: string;
  /** Explicit persistence key forwarded to `TanStackCrudTable` (defaults to `${pathname}:${entityName || title}`) */
  tableId?: string;
  /** Opt out of automatic server-side sort forwarding even when `viewModel.handleSortChange` exists */
  clientSideSorting?: boolean;

  /* ========================================
   * TABLE & FORM CONFIGURATION
   * ======================================== */
  /** Column definitions for the table */
  columns: CrudColumn<TItem>[];
  /** Field definitions for create form (omit for read-only views) */
  createFields?: FieldConfig[];
  /** Field definitions for edit form (omit for read-only views). Can be a function that receives the editing item to generate dynamic fields. */
  editFields?: FieldConfig[] | ((item: TItem) => FieldConfig[]);
  /** Initial values for create form */
  createInitialValues?: Record<string, any>;
  /** Function to get initial values for edit form */
  editInitialValues?: (item: TItem) => Record<string, any>;

  /* ========================================
   * ACTION CONFIGURATION
   * ======================================== */
  /** Function to generate individual row actions */
  getActions?: (vm: any, t: any, handleDelete?: (item: TItem) => void) => CrudAction<TItem>[];
  /** Generic bulk actions for selected items */
  bulkActions?: BulkAction[];
  /** Custom actions (always visible) */
  customActions?: CustomAction[];
  /** Whether bulk actions are enabled */
  enableBulkActions?: boolean;

  /* ========================================
   * CUSTOMIZATION
   * ======================================== */
  /** Custom header content (between title and table) */
  customHeaderContent?: React.ReactNode;
  /** Custom footer content (after table) */
  customFooterContent?: React.ReactNode;
  /** Additional props forwarded to the TanStackCrudTable engine */
  customTableProps?: Partial<TanStackCrudTableProps<any>>;
  /** Enable sticky actions column */
  stickyActions?: boolean;
  /** Optional layout preset ("standard" default, or "operational-split" 8/4 table + sticky inspector) */
  layoutPreset?: CrudLayoutPreset;
  /** Optional KPI cards strip (StatGridItem[], StatGridProps, or custom ReactNode) rendered above the workspace */
  kpiCards?: StatGridItem[] | StatGridProps | React.ReactNode;
  /**
   * Presentation of the KPI strip when `kpiCards` is a `StatGridItem[]`:
   *  - "cards" (default): the full `StatGrid` card grid.
   *  - "compact": a single ruled row of label / value figures. Collapses the
   *    KPI band from a multi-row card grid (~140px) into one ~52px strip so a
   *    data-first list page keeps Row 1 near the top of the fold. Only used
   *    for item-array KPIs; custom ReactNode / StatGridProps KPIs keep their
   *    own layout.
   */
  kpiStyle?: "cards" | "compact";
  /** Optional counted status filter tabs rendered above the CRUD table */
  statusTabs?: CrudStatusTabItem[];
  /** Active key for `statusTabs` */
  activeStatusTab?: string;
  /** Callback when the user activates a tab in `statusTabs` */
  onStatusTabChange?: (key: string) => void;
  /** Visual variant forwarded to `CrudStatusTabs` (default: `"pills"`, `ref_02.webp` target: `"underline"`) */
  statusTabsVariant?: CrudStatusTabVariant;
  /** Allow collapsing/expanding the KPI strip via trailing chevron button */
  kpiCollapsible?: boolean;
  /** Initial collapsed state when `kpiCollapsible` is true (default: `false`) */
  defaultKpiCollapsed?: boolean;
  /** Optional collapsible custom summary body hosted inside the Summary toggle strip */
  summaryContent?: React.ReactNode;
  /** Initial collapsed state for the ultra-slim horizontal Summary strip or custom `summaryContent` */
  defaultSummaryCollapsed?: boolean;
  /** Optional collapse state callback if consumer persists preference */
  onKpiCollapsedChange?: (collapsed: boolean) => void;
  /**
   * Unifies search, filters, sort/group/columns/density controls, custom `toolbarContent`,
   * and the `viewModes` switcher onto one single compact `44px`-height bar above the grid/kanban.
   * Defaults to `false` for backward compatibility.
   */
  integratedToolbar?: boolean;
  /** Optional inline/drawer Filter trigger rendered next to Search in `DataGridToolbar` */
  toolbarFilters?: React.ReactNode;
  /** Optional active filter count badge shown on the mobile `DataGridToolbar` Filters button */
  toolbarActiveFilterCount?: number;
  /** Optional active filter summary chips rendered below `DataGridToolbar` */
  toolbarAppliedFilters?: React.ReactNode;
  /** Forwarded to `TanStackCrudTable` (`enableColumnResizing`) */
  enableColumnResizing?: boolean;
  /** Forwarded to `TanStackCrudTable` (`enableDensityToggle`) */
  enableDensityToggle?: boolean;
  /** Opt in to `Focus Table` mode collapsing surrounding header/KPI/tab chrome while keeping active filters & exit */
  enableFocusMode?: boolean;
  /** Embedded surface preset (`S05-DEC-05`): hides page header and scopes keyboard shortcuts to container focus */
  embedded?: boolean;
  /** Named saved views surfaced as selector/tabs in unified chrome */
  savedViews?: CrudSavedView[];
  /** Active saved view ID */
  activeSavedViewId?: string | null;
  /** Callback when user picks a saved view */
  onSavedViewChange?: (view: CrudSavedView) => void;
  /** Optional trigger to create/save current view */
  onCreateSavedView?: () => void;
  /** Optional trigger to manage saved views */
  onManageSavedViews?: () => void;
  /** Row activation callback forwarded to `TanStackCrudTable` */
  onRowClick?: (item: TItem) => void;
  /** Optional navigation href resolver forwarded to `TanStackCrudTable` */
  getRowHref?: (item: TItem) => string | null | undefined;
  /** Optional right-side detail drawer renderer triggered on row click */
  renderDetailDrawer?: (item: TItem, helpers: CrudDetailDrawerHelpers) => React.ReactNode;
  /** Optional custom title formatter for the right-side detail drawer */
  detailDrawerTitle?: (item: TItem) => string;
  /** Optional subtitle formatter for the right-side detail drawer */
  detailDrawerSubtitle?: (item: TItem) => React.ReactNode;
  /** Controlled active row ID for `layoutPreset="operational-split"` */
  selectedRowId?: string | null;
  /** Callback when a row is selected or cleared in `layoutPreset="operational-split"` */
  onRowSelect?: (item: TItem | null) => void;
  /** Width preset for `< lg` DetailSheet fallback in `layoutPreset="operational-split"` */
  splitInspectorWidth?: "sm" | "md" | "lg" | "xl";
  /** Auto-select the first row on desktop in `layoutPreset="operational-split"` (default: true) */
  autoSelectFirstInSplit?: boolean;
  /** Custom mobile card renderer forwarded to TanStackCrudTable */
  renderMobileCard?: (item: TItem, actions?: CrudAction<TItem>[]) => React.ReactNode;
  /** Function to get display name for items */
  getItemDisplayName?: (item: TItem) => string;
  /** Translation key for item type */
  itemTypeKey?: string;
  /** Delete service for direct deletion */
  deleteService?: (id: string) => Promise<void>;
  /** Key to force form re-rendering */
  formKey?: number;
  /** Callback when create button is clicked */
  onCreateClick?: () => void | Promise<void>;
  /** Hide the add button */
  hideAddButton?: boolean;
  /** Hide all action buttons (add and refresh) */
  hideActionButtons?: boolean;
  /** Hide the page header completely (useful when embedded in a sub-shell) */
  hidePageHeader?: boolean;
  /** Hide the actions column completely (simpler than returning [] from getActions) */
  hideActionsColumn?: boolean;
  /** Custom render function for actions column - allows complete customization */
  renderActions?: (item: TItem) => React.ReactNode;
  /** Supported view modes for switching between Table, Kanban, CardGrid, Calendar, and SplitPane */
  viewModes?: CrudViewMode[];
  /** Initial/default view mode */
  defaultView?: CrudViewMode;
  /** Form presentation surface for Create/Edit dialogs */
  formSurface?: CrudFormSurface;
  /**
   * Enterprise Workflow Kanban configuration (powered by @dnd-kit + @tanstack/react-virtual).
   * Supports dynamic 2..N stages, swimlanes, and Smart 3-State Jira Drop Evaluation.
   */
  workflowKanbanConfig?: WorkflowKanbanConfig<TItem>;
  /** Field key used to group records into columns in Kanban view */
  kanbanGroupField?: string;
  /** Explicit ordered columns for Kanban view with labels, colors, indicators, and summaries */
  kanbanColumns?: KanbanColumnConfig<TItem>[];
  /** Custom render function for Kanban card */
  renderKanbanCard?: (item: TItem, actions: React.ReactNode, index: number) => React.ReactNode;
  /** Custom full Kanban board override content when activeViewMode === "Kanban" */
  customKanbanContent?: React.ReactNode;
  /** Search bar configuration for the built-in GenericTable search input */
  searchConfig?: {
    enabled?: boolean;
    placeholder?: string;
    debounceMs?: number;
    minSearchLength?: number;
  };
  /** Callback fired when an item is moved to another Kanban column (drag-and-drop or column transition) */
  onKanbanItemMove?: (item: TItem, targetColumnValue: string) => void | Promise<void>;

  /** Custom render function for CardGrid items */
  renderCardGridItem?: (item: TItem, actions: React.ReactNode, index: number) => React.ReactNode;
  /** Custom container class for CardGrid view */
  cardGridClassName?: string;
  /** Custom card className generator per item in CardGrid */
  getCardClassName?: (item: TItem) => string;

  /** Custom render function for SplitPane list items (left column) */
  renderSplitListItem?: (item: TItem, isSelected: boolean, index: number) => React.ReactNode;
  /** Custom render function for SplitPane detail panel (right column) */
  renderSplitDetail?: (item: TItem, actions: React.ReactNode) => React.ReactNode;

  /** Field key used to group records by date in Calendar view */
  calendarDateField?: string;
  /** Calendar layout preset: "agenda-cards" (default) or "month-grid" */
  calendarLayout?: CrudCalendarLayout;
  /** Controlled active month for `calendarLayout="month-grid"` */
  calendarMonth?: Date;
  /** Callback when month changes in `calendarLayout="month-grid"` */
  onCalendarMonthChange?: (month: Date) => void;
  /** Authoritative IANA timezone ID for Calendar day bucketing */
  calendarTimeZone?: string;
  /** Custom render function for Calendar items */
  renderCalendarItem?: (item: TItem, actions: React.ReactNode, index: number) => React.ReactNode;
  /** Custom group title formatter for Calendar view */
  calendarGroupFormatter?: (rawValue: any, item: TItem) => string;

  /** Where to render the view mode switcher: 'header' (default), 'toolbar', or 'both' */
  viewSwitchPosition?: "header" | "toolbar" | "both";
  /** Optional custom toolbar content rendered alongside the view mode switcher */
  toolbarContent?: React.ReactNode;
  /** Built-in bulk toolbar capabilities (CSV export, CSV import, PDF/print) */
  bulkOptions?: {
    enableCsvExport?: boolean;
    enableCsvImport?: boolean;
    enablePdfPrint?: boolean;
  };
  /** Enterprise Data Exchange Studio integration (import mapping studio, templates, formula-safe export) */
  dataExchange?: DataExchangeFeatureConfig;
  /** Opt-in adaptive Record Experience host (`SCRIPE-821` / `V07.1 S05 + Amendment A`). */
  recordExperience?: CrudRecordExperienceConfig<TItem>;

  /* ========================================
   * PERMISSIONS CONFIGURATION
   * ======================================== */
  /**
   * Permission configuration for this CRUD view.
   * If provided, controls visibility of Add button, Edit/Delete actions.
   * Can be boolean (static) or PermissionCode (dynamic check against user permissions).
   *
   * @example
   * // Static permissions
   * permissions: { canCreate: false, canDelete: true }
   *
   * @example
   * // Dynamic permissions (checks user's effective permissions)
   * permissions: { canCreate: "admins.create", canDelete: "admins.delete" }
   */
  permissions?: CrudPermissions;

  /**
   * Resource name for auto-generating permission codes.
   * If set, and permissions is not provided, will auto-check:
   * - canCreate: `{resource}.create`
   * - canUpdate: `{resource}.update`
   * - canDelete: `{resource}.delete`
   *
   * @example
   * resource: "admins" // Auto-checks admins.create, admins.update, admins.delete
   */
  resource?: string;

  /**
   * When set, GenericCrudView fetches this entity type's active custom-field
   * definitions and appends them to the create/edit form under a "Custom
   * Fields" section, then saves their values after a successful create or
   * update. See CustomFieldsExtensionApi (@core/crud/customFieldsExtension)
   * for how this is wired without core depending on the CustomFields module.
   *
   * REQUIREMENT: this screen's `createItem` must resolve to an object carrying
   * the new record's `id` — custom-field values are saved against that id
   * immediately after create. A create response without one throws a visible
   * error rather than silently dropping the values the user just typed.
   */
  entityTypeKey?: string;
}

export type GenericCrudConfig<TItem = any> = CrudConfig<TItem>;

interface GenericCrudViewProps<T> {
  // Original props (for backward compatibility)
  title?: string;
  subtitle?: string;
  columns?: any[];
  actions?: any[];
  createFields?: FieldConfig[];
  editFields?: FieldConfig[] | ((item: any) => FieldConfig[]);
  viewModel: any;
  pagination?: PaginationInfo & {
    onPageChange: (page: number) => void;
    onPageSizeChange?: (size: number) => void;
    pageSizeOptions?: number[];
  };
  search?: {
    value: string;
    onChange: (term: string) => void;
    inputRef?: React.RefObject<HTMLInputElement | null>;
    placeholder?: string;
  };

  // New configuration-based props
  config?: CrudConfig<T>;

  // Direct workbench props (optional overrides/aliases for config)
  tableId?: string;
  summaryContent?: React.ReactNode;
  defaultSummaryCollapsed?: boolean;
  toolbarFilters?: React.ReactNode;
  toolbarActiveFilterCount?: number;
  toolbarAppliedFilters?: React.ReactNode;
  onRowClick?: (item: T) => void;
  getRowHref?: (item: T) => string | null | undefined;
  renderDetailDrawer?: (item: T, helpers: CrudDetailDrawerHelpers) => React.ReactNode;
  detailDrawerTitle?: (item: T) => string;

  // Callback when create button is clicked
  onCreateClick?: () => void | Promise<void>;

  /** Optional custom empty state node */
  emptyState?: React.ReactNode;
}

function GenericCrudViewInner<T>(props: GenericCrudViewProps<T>) {
  const {
    title: propTitle,
    subtitle: propSubtitle,
    columns: propColumns,
    actions: propActions,
    createFields: propCreateFields,
    editFields: propEditFields,
    viewModel,
    pagination: propPagination,
    search: propSearch,
    config,
    onCreateClick,
    emptyState,
  } = props;
  const settings = useSettings();
  const { t, language } = useCrudI18n();
  const intlLocale = resolveIntlLocale(language ?? "en");
  const { hasPermission } = usePermissions();

  // Generic confirmation dialog lifecycle (toast ownership stays with each caller/handler)
  const actionConfirmation = useConfirmedAction();
  const { operationSuccess, operationError, info: toastInfo } = useEnhancedToast();

  const getViewModeLabel = useCallback(
    (mode: CrudViewMode): string => {
      switch (mode) {
        case "Table":
          return t("crud.views.table", { defaultValue: "Table" });
        case "Kanban":
          return t("crud.views.kanban", { defaultValue: "Kanban" });
        case "CardGrid":
          return t("crud.views.cardGrid", { defaultValue: "Card Grid" });
        case "Calendar":
          return t("crud.views.calendar", { defaultValue: "Calendar" });
        case "SplitPane":
          return t("crud.views.splitPane", { defaultValue: "Split Pane" });
        default:
          return mode;
      }
    },
    [t],
  );

  // Delete handler with confirmation dialog and delete-specific toast feedback
  const handleDelete = useCallback(
    async (item: T) => {
      const itemDisplayName = config?.getItemDisplayName
        ? config.getItemDisplayName(item)
        : (item as any).name || t("common.item");
      const itemType = config?.itemTypeKey ? t(config.itemTypeKey) : t("common.item");
      const id = typeof item === "string" ? item : (item as any).id;

      actionConfirmation.requestConfirmation(
        async () => {
          if (config?.deleteService) {
            await config.deleteService(id);
            await viewModel.refreshItems();
          } else {
            throw new Error("Delete service not configured");
          }
        },
        {
          title: t("common.confirmDelete"),
          description: t("crud.confirm.deleteItem", { name: itemDisplayName }),
          variant: "destructive",
          onSuccess: () => {
            operationSuccess("Delete", itemDisplayName);
          },
          onError: (error) => {
            if (isSudoCancelledError(error)) {
              toastInfo?.({
                title: t("profile.sudo.cancelledTitle"),
                description: t("profile.sudo.cancelledDescription"),
              });
              return;
            }
            operationError(
              "Delete",
              itemDisplayName,
              extractDeleteErrorMessage(error, undefined, itemType),
            );
          },
        },
      );
    },
    [actionConfirmation, viewModel, config, t, operationSuccess, operationError, toastInfo],
  );

  // Generic bulk action handler
  const handleBulkAction = useCallback(
    async (action: BulkAction, selectedIds: string[]) => {
      const execute = async () => {
        await action.onClick(selectedIds);
        viewModel.setSelectedItems([]);
        await viewModel.refreshItems();
      };

      if (action.requiresConfirmation || action.confirmTitle || action.confirmDescription) {
        actionConfirmation.requestConfirmation(execute, {
          title: action.confirmTitle || action.label,
          description:
            action.confirmDescription ||
            t("crud.confirm.bulkAction", {
              action: action.label.toLowerCase(),
              count: selectedIds.length,
            }),
          variant: action.variant === "destructive" ? "destructive" : "default",
        });
      } else {
        try {
          await execute();
        } catch {
          // Mutation error / Sudo cancellation handled by action caller
        }
      }
    },
    [actionConfirmation, viewModel, t],
  );

  // Generic custom action handler
  const handleCustomAction = useCallback(
    async (action: CustomAction) => {
      const execute = async () => {
        await action.onClick();
        await viewModel.refreshItems();
      };

      if (action.confirmTitle || action.confirmDescription) {
        actionConfirmation.requestConfirmation(execute, {
          title: action.confirmTitle || action.label,
          description:
            action.confirmDescription ||
            t("crud.confirm.globalAction", { action: action.label.toLowerCase() }),
          variant: action.variant === "destructive" ? "destructive" : "default",
        });
      } else {
        try {
          await execute();
        } catch {
          // Error / Sudo cancellation handled by action caller
        }
      }
    },
    [actionConfirmation, viewModel, t],
  );

  // Generic individual action handler
  const handleIndividualAction = useCallback(
    async (action: any, item: any) => {
      // If action has confirmTitle or confirmDescription, it needs confirmation
      if (action.confirmTitle || action.confirmDescription) {
        const itemDisplayName = config?.getItemDisplayName
          ? config.getItemDisplayName(item)
          : item.name || item.id;
        const resolvedDescription =
          typeof action.confirmDescription === "function"
            ? action.confirmDescription(item)
            : action.confirmDescription?.replace(/\{\{?name\}?\}/g, itemDisplayName);
        actionConfirmation.requestConfirmation(
          async () => {
            await action.onClick(item);
            await viewModel.refreshItems();
          },
          {
            title: action.confirmTitle || action.label,
            description:
              resolvedDescription ||
              t("crud.confirm.itemAction", {
                action: action.label.toLowerCase(),
                name: itemDisplayName,
              }),
            variant: action.confirmVariant || "default",
            confirmButtonText: action.confirmButtonText,
          },
        );
      } else {
        // No confirmation needed, execute and refresh if successful
        try {
          await action.onClick(item);
          await viewModel.refreshItems();
        } catch {
          // Error / Sudo cancellation handled by action caller
        }
      }
    },
    [actionConfirmation, viewModel, config, t],
  );

  // Handle create button click
  const handleCreateClick = useCallback(() => {
    // If a custom create handler is provided (e.g. page navigation), use it exclusively
    const onCreateHandler = onCreateClick || config?.onCreateClick;
    if (onCreateHandler) {
      onCreateHandler();
      return; // Don't open the modal — the handler owns the flow
    }
    // Otherwise open the create modal
    viewModel.setIsCreateModalOpen(true);
  }, [onCreateClick, config, viewModel]);

  // Use config if provided, otherwise use direct props (backward compatibility)
  const title = (config?.titleKey ? t(config.titleKey) : propTitle) || "";
  const subtitle =
    config?.customSubtitle || (config?.subtitleKey ? t(config.subtitleKey) : propSubtitle) || "";
  // The modal copy names ONE record, so it prefers the singular item type a
  // module declares and only falls back to the (usually plural) page title.
  const entity = config?.itemTypeKey ? t(config.itemTypeKey) : title;
  const allColumns = config?.columns || propColumns || [];

  // Dynamic custom-field table columns. Row ids re-derive every render
  // from the current page's items — useCustomFieldColumns internally guards
  // against refetching unless the SET of ids actually changed (pagination,
  // sort, filter, search), so this plain re-derivation needs no outer
  // memoization. The hook itself no-ops (and returns no columns) when
  // entityTypeKey is unset, so every screen without it is unaffected.
  const customFieldColumnOwnerIds = (viewModel.items || [])
    .map((item: any) => item?.id)
    .filter((id: unknown): id is string => typeof id === "string" && id.length > 0);
  const customFieldColumns = useCustomFieldColumns(
    config?.entityTypeKey,
    customFieldColumnOwnerIds,
  );

  // Field-level security, keyed on the screen's OWN resource — the same resource
  // that guards the record itself, never Custom Fields' admin resource. Getting
  // that wrong is not a smaller filter, it is no filter: it was the exact defect
  // that let custom-field values bypass FLS on the server until Tier 1 fixed it.
  const isFieldRestricted = useIsFieldRestricted(config?.resource);
  const explicitRestrictedFields = config?.customTableProps?.restrictedFields;
  const effectiveIsFieldRestricted = useMemo(
    () =>
      createDataGridFieldRestrictionChecker({
        isResourceFieldRestricted: isFieldRestricted,
        explicitRestrictedFields,
      }),
    [isFieldRestricted, explicitRestrictedFields],
  );

  // Only real field-level security hides a column now.
  //
  // There used to be a second layer here that dropped any column whose value
  // was null on every row of the CURRENT PAGE. It was a heuristic standing in
  // for FLS, and it was wrong in three ways: it read `item[col.key]` directly,
  // so a column whose `render` derives its content from other fields was
  // dropped even though it displays fine (that is why the Roles list had no
  // Description column — `Role` exposes descriptionEn/descriptionAr and no
  // `description` getter); it made columns appear and disappear as the user
  // paginated; and it had already forced a compatibility shim into the domain
  // model to work around itself.
  //
  // CUSTOM-FIELD COLUMNS ARE FILTERED TOO, on the same restricted set. They used
  // to be exempt, and the comment here justified it on the grounds that a custom
  // field's key "has no relationship to" the screen's static field names. That was
  // wrong on the only point that mattered: `buildCustomFieldColumn` sets
  // `key: definition.key` — the field's real machine key — which is precisely the
  // string an admin types into the restricted-field list and precisely what the
  // server now matches on. So the same filter applies, with no translation needed.
  //
  // This is defence in depth, not the control. After Tier 1 the server omits a
  // restricted custom field from the bulk response entirely, so its column would
  // usually not be built in the first place. Filtering here means the UI cannot
  // render a header for a field it will never receive a value for — including
  // against a stale cache or an older server.
  const customColumns = customFieldColumns.columns;
  const columns = useMemo(
    () => [
      ...allColumns.filter((col) => !isDataGridColumnRestricted(col, effectiveIsFieldRestricted)),
      ...customColumns.filter(
        (col) => !isDataGridColumnRestricted(col, effectiveIsFieldRestricted),
      ),
    ],
    [allColumns, effectiveIsFieldRestricted, customColumns],
  );

  // Wrap actions to use the generic individual action handler
  const rawActions = config?.getActions
    ? config.getActions(viewModel, t, handleDelete)
    : propActions;

  // Real screens (UsersView, DsrView, InvoiceListView, EditionsView,
  // TenantPlansView, TenantFeatureDefinitionsView, ThemeManagementView,
  // ConnectOnboardingView, …) render read-only lists and set neither
  // `config.createFields` nor the `createFields` prop, so this is genuinely
  // `undefined` at runtime — the `!` this used to carry was a lie the
  // compiler had no way to check. Every existing read of this variable
  // already guarded with `|| []`; keep it typed honestly so a future spread
  // (like createFieldsWithCustom below) can't skip that guard again.
  const createFields = config?.createFields || propCreateFields;
  const recordExperienceConfig = config?.recordExperience;
  const optionalRouter = useSafeOptionalRouter();
  const [detailDrawerItem, setDetailDrawerItem] = useState<T | null>(null);
  const [recordPrefsOpen, setRecordPrefsOpen] = useState(false);
  const [recordHostIntent, setRecordHostIntent] = useState<RecordHostIntent>("view");
  const [hostEditDirty, setHostEditDirty] = useState(false);
  const [pendingHostLeave, setPendingHostLeave] = useState<
    { kind: "close" } | { kind: "open"; row: T } | null
  >(null);
  const lastActivatedTriggerRef = useRef<HTMLElement | null>(null);
  const activeDetailDrawerItem = useMemo(() => {
    if (!detailDrawerItem) return null;
    const targetId = (detailDrawerItem as any)?.id;
    if (targetId == null) return detailDrawerItem;
    return (
      (viewModel.items || []).find((row: any) => String(row?.id) === String(targetId)) ??
      detailDrawerItem
    );
  }, [detailDrawerItem, viewModel.items]);
  const closeDetailDrawerImmediate = useCallback(() => {
    setDetailDrawerItem(null);
    setRecordHostIntent("view");
    setHostEditDirty(false);
    setPendingHostLeave(null);
  }, [setDetailDrawerItem, setRecordHostIntent, setHostEditDirty, setPendingHostLeave]);
  const closeDetailDrawer = useCallback(() => {
    if (recordExperienceConfig && recordHostIntent === "edit" && hostEditDirty) {
      setPendingHostLeave({ kind: "close" });
      return;
    }
    closeDetailDrawerImmediate();
  }, [
    closeDetailDrawerImmediate,
    hostEditDirty,
    recordExperienceConfig,
    recordHostIntent,
    setPendingHostLeave,
  ]);
  const hostActiveRecord = recordExperienceConfig ? activeDetailDrawerItem : null;
  const hostEditItem = recordHostIntent === "edit" ? hostActiveRecord : null;
  const hostViewItem = recordHostIntent === "view" ? hostActiveRecord : null;
  const customFieldsForCreate = useCustomFieldsFormFields(
    viewModel.isCreateModalOpen ? config?.entityTypeKey : undefined,
    undefined,
  );
  const customFieldsForEdit = useCustomFieldsFormFields(
    viewModel.isEditModalOpen || Boolean(hostEditItem) ? config?.entityTypeKey : undefined,
    viewModel.isEditModalOpen ? viewModel.editingItem?.id : (hostEditItem as any)?.id,
  );
  // The read-only View dialog and RecordExperienceHost view mode use their own
  // active item ids (never editingItem) so custom fields hydrate accurately.
  const customFieldsForView = useCustomFieldsFormFields(
    viewModel.viewModalOpen || Boolean(hostViewItem) ? config?.entityTypeKey : undefined,
    viewModel.viewModalOpen ? viewModel.viewItem?.id : (hostViewItem as any)?.id,
  );

  const rawCustomConfigs = customFieldsForCreate.fieldConfigs;
  const createFieldsWithCustom = useMemo(() => {
    const hasCustomFields = rawCustomConfigs.length > 0;
    const hasSendSetupEmail = Boolean(createFields?.some((f) => f.name === "sendSetupEmail"));
    const alreadyHasDeferSwitch = Boolean(
      createFields?.some((f) => f.name === "deferCustomFieldsToSetup"),
    );

    // If there are no custom fields for the entity, do not include deferCustomFieldsToSetup
    let baseFields = createFields ?? [];
    if (!hasCustomFields && alreadyHasDeferSwitch) {
      baseFields = baseFields.filter((f) => f.name !== "deferCustomFieldsToSetup");
    }

    if (!hasCustomFields) {
      return baseFields.filter((field) => !isFieldRestricted(field.name));
    }

    const shouldInjectDeferSwitch = hasSendSetupEmail && !alreadyHasDeferSwitch;
    const hasDeferSwitch = alreadyHasDeferSwitch || shouldInjectDeferSwitch;

    const mappedCustomConfigs = hasDeferSwitch
      ? rawCustomConfigs.map((fc) => ({
          ...fc,
          isVisible: (values: Record<string, any>) =>
            (values.sendSetupEmail === false || values.deferCustomFieldsToSetup === false) &&
            (!fc.isVisible || fc.isVisible(values)),
        }))
      : rawCustomConfigs;

    const injectedFields: FieldConfig[] = [];
    if (shouldInjectDeferSwitch) {
      const deferSwitch: FieldConfig = {
        name: "deferCustomFieldsToSetup",
        label: t("admin.deferCustomFieldsToSetup") || "Complete custom fields during account setup",
        type: "switch",
        description:
          t("admin.deferCustomFieldsToSetupDescription") ||
          "Allow completing custom fields during the account setup invitation flow",
        section: "Custom Fields",
        defaultValue: false,
        isVisible: (values: Record<string, any>) => values.sendSetupEmail !== false,
      };
      injectedFields.push(deferSwitch);
    }

    return [...baseFields, ...injectedFields, ...mappedCustomConfigs].filter(
      (field) => !isFieldRestricted(decodeCustomFieldName(field.name) ?? field.name),
    );
  }, [createFields, rawCustomConfigs, isFieldRestricted, t]);

  /**
   * Splits a submitted form's data into the entity's own fields and the
   * custom-field values contributed by customFieldsForCreate/Edit — the
   * latter are namespaced (encodeCustomFieldName) precisely so this split is
   * unambiguous. Pure function of the form data; doesn't need to know which
   * FieldConfig[] produced which entries.
   */
  const splitCustomFieldValues = useCallback((data: Record<string, any>) => {
    const entityData: Record<string, any> = {};
    const customFieldValues: Record<string, unknown> = {};
    for (const [name, value] of Object.entries(data)) {
      const decoded = decodeCustomFieldName(name);
      if (decoded !== null) {
        // A cleared input submits "". The API reads null as "clear this value
        // in place", but rejects "" for a Number field (it fails decimal
        // parsing → 422) and would store "" verbatim for a Text field with no
        // way back to unset. Boolean/Select/Date controls don't produce "" the
        // same way, so mapping it unconditionally here is safe and needs no
        // per-type branch. Deliberately NOT applied to entityData below: the
        // screen's own fields keep whatever they submit today.
        customFieldValues[decoded] = value === "" ? null : value;
      } else {
        entityData[name] = value;
      }
    }
    return { entityData, customFieldValues };
  }, []);

  // Support dynamic editFields: if it's a function, resolve it with the current editing item
  const resolveEditFields = useCallback(
    (editingItem: any): FieldConfig[] => {
      const raw = config?.editFields || propEditFields || propCreateFields;
      if (typeof raw === "function") {
        // Only invoke with a real item. This runs on every render, including
        // the ones after the edit modal closes and `editingItem` is back to
        // null — and the call sites that use the function form type the
        // parameter as non-nullable, so any property access inside threw the
        // moment the dialog was dismissed.
        return editingItem ? raw(editingItem) : [];
      }
      return (raw || createFields || []) as FieldConfig[];
    },
    [config, propEditFields, propCreateFields, createFields],
  );
  const editingItem = viewModel.editingItem;
  const editFieldsOwn = useMemo(
    () => resolveEditFields(editingItem),
    [resolveEditFields, editingItem],
  );
  const editCustomFieldConfigs = customFieldsForEdit.fieldConfigs;
  const editFieldsWithCustom = useMemo(
    () =>
      [...editFieldsOwn, ...editCustomFieldConfigs].filter(
        (field) => !isFieldRestricted(decodeCustomFieldName(field.name) ?? field.name),
      ),
    [editFieldsOwn, editCustomFieldConfigs, isFieldRestricted],
  );
  // Same entity-owned field set as Edit (editFieldsOwn) — View has never had
  // its own field-shape resolution, only the custom-field portion needs the
  // view-item-keyed source.
  const viewCustomFieldConfigs = customFieldsForView.fieldConfigs;
  const viewFieldsWithCustom = useMemo(
    () =>
      [...editFieldsOwn, ...viewCustomFieldConfigs].filter(
        (field) => !isFieldRestricted(decodeCustomFieldName(field.name) ?? field.name),
      ),
    [editFieldsOwn, viewCustomFieldConfigs, isFieldRestricted],
  );

  // NOTE (not fixed here): this key embeds `editingItem?.id`, and
  // `closeEditModal` nulls `editingItem` in the same batch that closes the
  // modal — so during the exit animation the key flips and the form remounts
  // empty for a couple of frames. Freezing it needs the last item id to survive
  // the close, which belongs in the viewmodel; doing it in the view requires
  // reading a ref during render, which this codebase's lint rules correctly
  // forbid. Tracked separately rather than papered over.
  //
  // Hashes the SCREEN'S OWN field names only — never the custom-field configs.
  // GenericModal uses this string as a React `key` on the wrapper around
  // GenericForm, so anything in it that changes while the modal is open
  // unmounts the form and throws away everything the user typed. Custom fields
  // arrive asynchronously and grow by one every time the inline "+ Add custom
  // field" dialog succeeds; keying on them wiped the open form on each add.
  // GenericForm already absorbs a growing `fields` array without a remount (it
  // seeds only fields that have no value yet, preserving typed input), so no
  // remount is needed for custom fields to appear or to pick up their stored
  // values on edit.
  const editFormKey = `edit-form-${
    viewModel.editingItem?.id || "new"
  }-${JSON.stringify(editFieldsOwn?.map((f) => f.name).sort())}-${config?.formKey || 0}`;

  // Auto-generate pagination and search for config-based usage
  const rawPagination =
    propPagination ||
    (config && viewModel.pagination && Number.isFinite(viewModel.pagination.page)
      ? {
          ...viewModel.pagination,
          onPageChange: viewModel.changePage,
          onPageSizeChange: viewModel.changePageSize,
        }
      : undefined);

  const itemsLength = viewModel.items ? viewModel.items.length : 0;
  const pagination = rawPagination
    ? (() => {
        const itemsCount = Number.isFinite(rawPagination.itemsCount)
          ? Math.max(0, rawPagination.itemsCount)
          : itemsLength;
        const pageSize =
          Number.isFinite(rawPagination.pageSize) && rawPagination.pageSize > 0
            ? rawPagination.pageSize
            : Math.max(itemsCount, 10);
        const page =
          Number.isFinite(rawPagination.page) && rawPagination.page > 0 ? rawPagination.page : 1;
        const pagesCount =
          Number.isFinite(rawPagination.pagesCount) && rawPagination.pagesCount > 0
            ? rawPagination.pagesCount
            : Math.max(1, Math.ceil(itemsCount / pageSize));

        return {
          ...rawPagination,
          page,
          itemsCount,
          pageSize,
          pagesCount,
        };
      })()
    : undefined;

  const search = propSearch
    ? {
        ...propSearch,
        placeholder: propSearch.placeholder ?? config?.searchConfig?.placeholder,
      }
    : config && config.searchConfig?.enabled !== false
      ? {
          value: viewModel.searchValue,
          onChange: viewModel.handleSearchChange,
          inputRef: viewModel.searchInputRef,
          placeholder: config.searchConfig?.placeholder,
        }
      : undefined;

  // ========================================
  // PERMISSION CHECKING LOGIC
  // ========================================
  // Call permission hooks at the top level (not inside useMemo/useCallback)
  const resource = config?.resource;
  const resourceViewPerm = usePermission(resource ? `${resource}.view` : "");
  const resourceCreatePerm = usePermission(resource ? `${resource}.create` : "");
  const resourceUpdatePerm = usePermission(resource ? `${resource}.update` : "");
  const resourceDeletePerm = usePermission(resource ? `${resource}.delete` : "");

  // Helper function to resolve permission values (no hooks inside)
  const resolvePermissionValue = useCallback(
    (value: boolean | PermissionCode | undefined, fallbackPermission: boolean): boolean => {
      if (value === undefined) {
        return fallbackPermission;
      }
      if (typeof value === "boolean") {
        return value;
      }
      // A string IS a permission code — the documented form of this API.
      // It used to fall through to `fallbackPermission`, and for a config
      // that declares codes but no `resource` that fallback is
      // usePermission("") === true (use-permission.ts:35). So every module
      // using the documented string form failed OPEN: the control rendered
      // for every user regardless of their permissions. `hasPermission` is
      // the provider's memoised checker, so this fails CLOSED instead.
      return hasPermission(value);
    },
    [hasPermission],
  );

  // Compute effective permissions
  const perms = config?.permissions;
  const effectivePermissions = useMemo(() => {
    // If permissions object is provided, use it with fallbacks
    if (perms) {
      return {
        canView: resolvePermissionValue(perms.canView, resourceViewPerm),
        canCreate: resolvePermissionValue(perms.canCreate, resourceCreatePerm),
        canUpdate: resolvePermissionValue(perms.canUpdate, resourceUpdatePerm),
        canDelete: resolvePermissionValue(perms.canDelete, resourceDeletePerm),
      };
    }

    // If resource is provided, use the pre-computed permission values
    if (resource) {
      return {
        canView: resourceViewPerm,
        canCreate: resourceCreatePerm,
        canUpdate: resourceUpdatePerm,
        canDelete: resourceDeletePerm,
      };
    }

    // Default: all allowed (for backward compatibility)
    return {
      canView: true,
      canCreate: true,
      canUpdate: true,
      canDelete: true,
    };
  }, [
    perms,
    resource,
    resolvePermissionValue,
    resourceViewPerm,
    resourceCreatePerm,
    resourceUpdatePerm,
    resourceDeletePerm,
  ]);

  // Determine if Add button should be shown
  const showAddButton = !config?.hideAddButton && effectivePermissions.canCreate;

  // Hide actions column if specified.
  // Declared AFTER the permission block on purpose: `canUpdate`/`canDelete`
  // are documented as gating the row's Edit/Delete actions (see CrudPermissions)
  // but were computed and never read. There is no built-in Edit/Delete — every
  // module supplies its own through `getActions` — so gating keys off the two
  // things that ARE identifiable: an action whose `onClick` is the injected
  // `handleDelete`, and the opt-in `isEdit`/`isDelete` flags. An action that
  // declares neither is never auto-hidden, so no existing config changes.
  const actions = config?.hideActionsColumn
    ? undefined
    : rawActions
        ?.filter((action) => {
          if (action.requiredPermission && !hasPermission(action.requiredPermission)) {
            return false;
          }
          const isDeleteAction = action.isDelete || action.onClick === handleDelete;
          if (isDeleteAction && !effectivePermissions.canDelete) {
            return false;
          }
          if (action.isEdit && !effectivePermissions.canUpdate) {
            return false;
          }
          return true;
        })
        .map((action) => ({
          ...action,
          onClick:
            action.onClick === handleDelete
              ? handleDelete
              : (item: any) => handleIndividualAction(action, item),
        }));

  // The glyph only — PageHeader owns the tile, its size and its single accent
  // hue. The per-resource colours this used to hand out (success for parties,
  // danger for analytics…) gave each list page an accent found nowhere else in
  // the product, which is the incoherence the shared header exists to end.
  const getPageIcon = (): LucideIcon => {
    // Keyed off `resource` ONLY. This used to also match English substrings
    // against `title`, which is the TRANSLATED page title — so in Arabic none
    // of them matched and the page icon changed when the user switched
    // language.
    const res = config?.resource?.toLowerCase() || "";

    if (res.includes("staff") || res.includes("hrms") || res.includes("party")) return Users;
    if (res.includes("crm") || res.includes("lead")) return Users;
    if (res.includes("work") || res.includes("task")) return ListTodo;
    if (res.includes("custom") || res.includes("field")) return Sliders;
    if (res.includes("analytics") || res.includes("metric") || res.includes("event"))
      return Activity;
    if (res.includes("compliance") || res.includes("consent") || res.includes("gdpr"))
      return ShieldCheck;
    if (
      res.includes("entitlement") ||
      res.includes("quota") ||
      res.includes("plan") ||
      res.includes("billing")
    )
      return Key;
    return FileText;
  };

  const permittedBulkActions: BulkAction[] =
    config?.enableBulkActions === true && config?.bulkActions
      ? config.bulkActions.filter(
          (action) => !action.requiredPermission || hasPermission(action.requiredPermission),
        )
      : [];

  const wrappedTableBulkActions: DataGridBulkAction[] = permittedBulkActions.map((action) => ({
    ...action,
    confirmationHandledByHost: true,
    onClick: (selectedIds: string[]) => handleBulkAction(action, selectedIds),
  }));

  const fallbackSearchInputRef = useRef<HTMLInputElement | null>(null);
  const activeSearchInputRef = search?.inputRef ?? fallbackSearchInputRef;
  const [tableDensityOverride, setTableDensityOverride] = useState<CrudTableDensity | undefined>(
    undefined,
  );
  const resolvedTableDensity: CrudTableDensity =
    tableDensityOverride ??
    (settings.tableStyle === "compact" || settings.spacingSize === "compact"
      ? "compact"
      : "comfortable");
  const [integratedSearchTerm, setIntegratedSearchTerm] = useState<string>(search?.value ?? "");
  const [prevIntegratedSearchValue, setPrevIntegratedSearchValue] = useState<string | undefined>(
    search?.value,
  );
  const [lastIntegratedEmitted, setLastIntegratedEmitted] = useState<string>(search?.value ?? "");

  if (search?.value !== undefined && search.value !== prevIntegratedSearchValue) {
    setPrevIntegratedSearchValue(search.value);
    setIntegratedSearchTerm(search.value);
    setLastIntegratedEmitted(search.value);
  }

  const integratedDebounceMs = config?.searchConfig?.debounceMs ?? 300;
  const onIntegratedSearchChange = search?.onChange;
  const isIntegratedEnabled = Boolean(config?.integratedToolbar);
  useEffect(() => {
    if (!isIntegratedEnabled || !onIntegratedSearchChange || integratedDebounceMs <= 0) return;
    if (integratedSearchTerm === lastIntegratedEmitted) return;
    const timer = setTimeout(() => {
      setLastIntegratedEmitted(integratedSearchTerm);
      onIntegratedSearchChange(integratedSearchTerm);
    }, integratedDebounceMs);
    return () => clearTimeout(timer);
  }, [
    isIntegratedEnabled,
    onIntegratedSearchChange,
    integratedSearchTerm,
    lastIntegratedEmitted,
    integratedDebounceMs,
  ]);

  const savedViewsList = config?.savedViews;
  const activeSavedViewIdProp = config?.activeSavedViewId;
  const activeSavedView = useMemo(() => {
    if (!savedViewsList || savedViewsList.length === 0) return undefined;
    return (
      savedViewsList.find((v) => v.id === activeSavedViewIdProp) ??
      savedViewsList.find((v) => v.isDefault) ??
      savedViewsList[0]
    );
  }, [savedViewsList, activeSavedViewIdProp]);

  const onSavedViewChange = config?.onSavedViewChange;
  const isClientSideSorting = config?.clientSideSorting === true;
  const handleSelectSavedView = useCallback(
    (view: CrudSavedView) => {
      if (view.density) {
        setTableDensityOverride(view.density);
      }
      if (
        view.sortColumn &&
        !isClientSideSorting &&
        typeof viewModel?.handleSortChange === "function"
      ) {
        viewModel.handleSortChange(view.sortColumn, view.sortDirection ?? "asc");
      }
      onSavedViewChange?.(view);
    },
    [onSavedViewChange, isClientSideSorting, viewModel],
  );

  const recordExperienceRowHref = props.getRowHref ?? config?.getRowHref;
  const hasFullPageRecordTarget = Boolean(
    recordExperienceConfig?.onNavigateFullPage ||
    recordExperienceRowHref ||
    recordExperienceConfig?.capability?.getCanonicalHref,
  );
  const resolvedRecordCapability = useMemo<RecordExperienceCapability>(() => {
    const defaultViewModes: RecordViewMode[] = hasFullPageRecordTarget
      ? ["side_sheet", "split_view", "dialog", "expanded_row", "full_page"]
      : ["side_sheet", "split_view", "dialog", "expanded_row"];
    const defaultEditModes: RecordEditMode[] = hasFullPageRecordTarget
      ? ["side_sheet", "dialog", "full_page"]
      : ["side_sheet", "dialog"];
    return {
      registryKey: recordExperienceConfig?.registryKey ?? config?.resource ?? "generic.crud",
      allowedViewModes: defaultViewModes,
      allowedEditModes: defaultEditModes,
      domainDefaultView: "side_sheet",
      domainDefaultEdit: "dialog",
      ...(recordExperienceRowHref
        ? {
            getCanonicalHref: (recordId: string) =>
              recordExperienceRowHref({ id: recordId } as unknown as T) ?? "",
          }
        : {}),
      ...(recordExperienceConfig?.capability ?? {}),
    };
  }, [
    config?.resource,
    hasFullPageRecordTarget,
    recordExperienceConfig?.capability,
    recordExperienceConfig?.registryKey,
    recordExperienceRowHref,
  ]);
  const syncedRecordPrefs = useSyncedRecordDisplayPreferences({
    capability: resolvedRecordCapability,
    containerWidth: recordExperienceConfig?.containerWidthOverride ?? 1280,
    enabled: Boolean(recordExperienceConfig),
  });
  const openRecordForView = useCallback(
    (row: T) => {
      if (recordExperienceConfig && recordHostIntent === "edit" && hostEditDirty) {
        setPendingHostLeave({ kind: "open", row });
        return;
      }
      if (typeof document !== "undefined" && document.activeElement instanceof HTMLElement) {
        lastActivatedTriggerRef.current = document.activeElement;
      }
      setHostEditDirty(false);
      setRecordHostIntent("view");
      setDetailDrawerItem(row);
    },
    [
      hostEditDirty,
      recordExperienceConfig,
      recordHostIntent,
      setPendingHostLeave,
      setHostEditDirty,
      setRecordHostIntent,
      setDetailDrawerItem,
    ],
  );

  const initialSummaryCollapsed =
    props.defaultSummaryCollapsed ??
    config?.defaultSummaryCollapsed ??
    config?.defaultKpiCollapsed ??
    false;
  const [summaryCollapsed, setSummaryCollapsed] = useState<boolean>(
    Boolean(initialSummaryCollapsed),
  );
  const onKpiCollapsedChange = config?.onKpiCollapsedChange;
  const handleSummaryCollapsedChange = useCallback(
    (nextCollapsed: boolean) => {
      setSummaryCollapsed(nextCollapsed);
      onKpiCollapsedChange?.(nextCollapsed);
    },
    [onKpiCollapsedChange],
  );

  // Keyboard shortcut listener for power users.
  //
  // This listener is global (window) and used to be unguarded, which made it a
  // dialog killer: Ctrl/Cmd+K pulled focus to the page-level search input while
  // a create/edit modal was open, and because GenericModal is `modal={false}`
  // (deliberately — see generic-modal.tsx) that focus move outside the panel
  // dismissed it mid-edit. Alt+N and Alt+R fired from inside open forms too.
  // Two guards now: never while the user is typing, never while any dialog is
  // open.
  const isEmbeddedSurface = Boolean(config?.embedded);
  const [isTableFocusMode, setIsTableFocusMode] = useState(false);

  useEffect(() => {
    if (isEmbeddedSurface) return;
    const isTypingTarget = (target: EventTarget | null): boolean => {
      const el = target as HTMLElement | null;
      if (!el) return false;
      if (el.isContentEditable) return true;
      const tag = el.tagName;
      return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
    };

    const anyDialogOpen = (): boolean =>
      viewModel.isCreateModalOpen ||
      viewModel.isEditModalOpen ||
      viewModel.viewModalOpen ||
      Boolean(activeDetailDrawerItem) ||
      // Covers dialogs this view does not own (module-specific modals,
      // confirmation dialogs, command palette) — Radix stamps both attributes.
      document.querySelector('[role="dialog"][data-state="open"]') !== null;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target) || anyDialogOpen()) return;

      // Focus search input: Cmd/Ctrl + K (layout-invariant physical KeyK)
      if (isCommandSearchShortcut(e)) {
        e.preventDefault();
        activeSearchInputRef.current?.focus();
        return;
      }
      // AltGr reports altKey AND ctrlKey; on Arabic and most European layouts
      // that combination is how real characters are typed, so it must not be
      // read as a shortcut.
      if (!e.altKey || e.ctrlKey) return;

      // Open add modal: Alt + N (layout-invariant physical KeyN, only if allowed)
      if (e.code === "KeyN" && showAddButton) {
        e.preventDefault();
        handleCreateClick();
      }
      // Refresh list: Alt + R (layout-invariant physical KeyR)
      if (e.code === "KeyR") {
        e.preventDefault();
        viewModel.refresh();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeSearchInputRef, showAddButton, handleCreateClick, viewModel, isEmbeddedSurface]);

  const [userSelectedViewMode, setUserSelectedViewMode] = useState<CrudViewMode | null>(null);
  const resolvedDefaultView: CrudViewMode =
    config?.defaultView && config.viewModes?.includes(config.defaultView)
      ? config.defaultView
      : (config?.viewModes?.[0] ?? "Table");
  const activeViewMode: CrudViewMode =
    userSelectedViewMode && (!config?.viewModes || config.viewModes.includes(userSelectedViewMode))
      ? userSelectedViewMode
      : resolvedDefaultView;
  const setActiveViewMode = setUserSelectedViewMode;
  const isTableViewMode =
    activeViewMode !== "CardGrid" &&
    activeViewMode !== "Kanban" &&
    activeViewMode !== "Calendar" &&
    activeViewMode !== "SplitPane";
  const [prevIsTableViewMode, setPrevIsTableViewMode] = useState(isTableViewMode);
  if (prevIsTableViewMode !== isTableViewMode) {
    setPrevIsTableViewMode(isTableViewMode);
    if (!isTableViewMode && isTableFocusMode) {
      setIsTableFocusMode(false);
    }
  }
  const [splitSelectedId, setSplitSelectedId] = useState<string | null>(null);
  const [isDataExchangeOpen, setIsDataExchangeOpen] = useState(false);
  const csvInputRef = useRef<HTMLInputElement | null>(null);
  const isBelowLg = useIsBelowLg();
  const isOperationalSplit = config?.layoutPreset === "operational-split";
  const hasControlledRowSelection = config?.selectedRowId !== undefined;
  const activeSplitRowId = hasControlledRowSelection
    ? (config?.selectedRowId ?? null)
    : splitSelectedId;
  const onRowSelect = config?.onRowSelect;

  const handleOperationalRowClick = useCallback(
    (item: any) => {
      const nextId = String(item?.id ?? "");
      if (!hasControlledRowSelection) {
        setSplitSelectedId(nextId || null);
      }
      onRowSelect?.(item as T);
    },
    [hasControlledRowSelection, onRowSelect],
  );

  const handleClearOperationalSelection = useCallback(() => {
    if (!hasControlledRowSelection) {
      setSplitSelectedId(null);
    }
    onRowSelect?.(null);
  }, [hasControlledRowSelection, onRowSelect]);

  const resourceName = config?.resource;
  const handleCsvExport = useCallback(() => {
    const items: any[] = viewModel.items || [];
    const { csvBlob } = buildAuthorizedDataGridExport({
      rows: items,
      columns,
      isRestricted: effectiveIsFieldRestricted,
      selectedIds: viewModel.selectedItems,
    });
    downloadBlobFile(csvBlob, `${resourceName || "records"}-export.csv`);
  }, [viewModel.items, viewModel.selectedItems, columns, effectiveIsFieldRestricted, resourceName]);

  const parseCsvLine = useCallback((line: string): string[] => {
    const out: string[] = [];
    let cur = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (inQuotes) {
        if (ch === '"') {
          if (line[i + 1] === '"') {
            cur += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          cur += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        out.push(cur.trim());
        cur = "";
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  }, []);

  const handleCsvImportFile = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file || !viewModel.createItem) return;
      try {
        const text = await file.text();
        const lines = text
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean);
        if (lines.length < 2) return;
        const unsafeImportKeys = new Set(["__proto__", "constructor", "prototype"]);
        const headers = parseCsvLine(lines[0]);
        for (let i = 1; i < lines.length; i++) {
          const values = parseCsvLine(lines[i]);
          const payload: Record<string, any> = {};
          headers.forEach((header, idx) => {
            const matchedCol = columns.find(
              (c) =>
                c.key.toLowerCase() === header.toLowerCase() ||
                c.label.toLowerCase() === header.toLowerCase(),
            );
            const key = matchedCol ? matchedCol.key : header;
            if (key && key !== "id" && !unsafeImportKeys.has(key)) {
              payload[key] = values[idx] ?? "";
            }
          });
          await viewModel.createItem(payload);
        }
        await viewModel.refreshItems?.();
        operationSuccess?.(t("common.success") || "CSV imported");
      } catch (err: any) {
        operationError?.(err?.message || "CSV import failed");
      } finally {
        e.target.value = "";
      }
    },
    [columns, viewModel, operationSuccess, operationError, t, parseCsvLine],
  );

  const handlePdfPrint = useCallback(() => {
    if (typeof window !== "undefined") {
      window.print();
    }
  }, []);

  const getButtonSize = () => {
    switch (settings.spacingSize) {
      case "compact":
        return "sm";
      case "comfortable":
      case "spacious":
        return "lg";
      default:
        return "default";
    }
  };

  // `canView` is documented as "if false, entire view is hidden" but was
  // computed and never read, so a module that declared it got no enforcement
  // at all. It is enforced here, above every other branch — a user without
  // read permission must not see the list, its count, or its empty state.
  if (!effectivePermissions.canView) {
    return (
      <EmptyState
        icon={Lock}
        title={t("notAuthorized.title")}
        description={t("notAuthorized.description")}
      />
    );
  }

  // These two early returns replace the ENTIRE view — including any open
  // modal, which is then unmounted mid-edit. That is reachable: a tenant whose
  // list is empty (exactly the person clicking "Add") hits `items.length === 0`
  // the moment a refetch starts with no cached previous data, and the create
  // form vanishes while they are typing in it. Suppressing them while a dialog
  // is open keeps the dialog mounted; the list underneath is not what the user
  // is looking at anyway.
  //
  // Still outstanding: both branches discard the page header, search and
  // pagination rather than rendering a skeleton in place. That is a layout
  // change too large to make safely here and is tracked separately.
  const pathname = useResolvedPathname();
  const resolvedTableId = resolveCrudTableId({
    tableId: props.tableId ?? config?.tableId,
    pathname: pathname ?? (typeof window !== "undefined" ? window.location.pathname : ""),
    entityName: config?.entityName,
    title,
  });

  const effectiveSummaryContent = props.summaryContent ?? config?.summaryContent;

  const anyModalOpen =
    viewModel.isCreateModalOpen ||
    viewModel.isEditModalOpen ||
    viewModel.viewModalOpen ||
    Boolean(activeDetailDrawerItem) ||
    isDataExchangeOpen;

  const isInitialLoading = Boolean(viewModel.loading && (viewModel.items?.length ?? 0) === 0);
  const isBackgroundRefreshing = Boolean(viewModel.loading && (viewModel.items?.length ?? 0) > 0);

  if (viewModel.error && viewModel.items.length === 0 && !anyModalOpen) {
    return <ErrorMessage message={viewModel.error} onRetry={viewModel.refresh} />;
  }

  const availableViewModes: CrudViewMode[] =
    config?.viewModes && config.viewModes.length > 0 ? config.viewModes : ["Table"];
  const isIntegratedToolbar = Boolean(config?.integratedToolbar);
  const effectiveViewSwitchPosition =
    config?.viewSwitchPosition ??
    (isIntegratedToolbar || config?.hidePageHeader ? "toolbar" : "header");

  const renderViewModeIcon = (mode: CrudViewMode, className: string): React.ReactNode => {
    switch (mode) {
      case "Kanban":
        return <Columns3 className={className} aria-hidden="true" />;
      case "CardGrid":
        return <LayoutGrid className={className} aria-hidden="true" />;
      case "Calendar":
        return <CalendarIcon className={className} aria-hidden="true" />;
      case "SplitPane":
        return <PanelLeft className={className} aria-hidden="true" />;
      default:
        return <Table2 className={className} aria-hidden="true" />;
    }
  };

  const hasStatusTabs = Boolean(config?.statusTabs && config.statusTabs.length > 0);
  const hasSavedViews = Boolean(config?.savedViews && config.savedViews.length > 0);
  const renderSavedViewsAsTabs =
    !hasStatusTabs && hasSavedViews && config?.statusTabsVariant === "underline";
  const hasUnderlineTabsRow = hasStatusTabs
    ? (config?.statusTabsVariant ?? "pills") === "underline"
    : renderSavedViewsAsTabs;

  const renderViewSwitcher = (className?: string) => {
    if (availableViewModes.length <= 1) return null;
    return (
      <fieldset
        className={cn(
          "m-0 max-w-full min-w-0 flex-wrap items-center rounded-nx-md border border-nx-line bg-nx-ground p-0.5",
          hasUnderlineTabsRow ? "hidden md:inline-flex" : "inline-flex",
          className,
        )}
        aria-label={t("crud.views.switcherLabel", { defaultValue: "View mode switcher" })}
      >
        {availableViewModes.map((mode) => {
          const active = activeViewMode === mode;
          const modeLabel = getViewModeLabel(mode);
          return (
            <Button
              key={mode}
              type="button"
              variant="ghost"
              size="sm"
              aria-label={modeLabel}
              title={modeLabel}
              aria-pressed={active}
              onClick={() => setActiveViewMode(mode)}
              data-testid={`toggle-${mode.toLowerCase()}-view`}
              className={cn(
                isIntegratedToolbar
                  ? "min-h-8 h-8 px-2 xl:px-2.5 text-xs"
                  : "min-h-[36px] h-9 px-3 text-xs",
                "border",
                active
                  ? "border-[color:color-mix(in_srgb,var(--nx-accent)_40%,transparent)] bg-nx-accent-wash font-semibold text-nx-accent hover:bg-nx-accent-wash hover:text-nx-accent"
                  : "border-transparent text-nx-ink-2 hover:text-nx-ink",
              )}
            >
              {renderViewModeIcon(
                mode,
                cn("h-3.5 w-3.5", isIntegratedToolbar ? "xl:me-1.5" : "me-1.5"),
              )}
              <span className={cn(isIntegratedToolbar ? "hidden xl:inline" : "inline")}>
                {modeLabel}
              </span>
            </Button>
          );
        })}
      </fieldset>
    );
  };

  const mobileViewSwitcherNode =
    availableViewModes.length > 1 ? (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="sm"
            data-testid="crud-mobile-view-trigger"
            className="h-9 gap-1.5 border-nx-line bg-nx-surface px-2.5 text-xs font-medium text-nx-ink hover:bg-nx-hover"
          >
            {renderViewModeIcon(activeViewMode, "size-3.5 shrink-0 text-nx-ink-2")}
            <span>{getViewModeLabel(activeViewMode)}</span>
            <ChevronDown className="size-3.5 shrink-0 text-nx-ink-3" aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-[160px]">
          {availableViewModes.map((mode) => {
            const active = activeViewMode === mode;
            return (
              <DropdownMenuItem
                key={mode}
                onClick={() => setActiveViewMode(mode)}
                className={cn(
                  "flex items-center justify-between gap-2 text-xs",
                  active && "bg-nx-accent-wash font-semibold text-nx-accent",
                )}
              >
                <span className="flex items-center gap-2">
                  {renderViewModeIcon(mode, "size-3.5 shrink-0")}
                  <span>{getViewModeLabel(mode)}</span>
                </span>
                {active && (
                  <Check className="size-3.5 shrink-0 text-nx-accent" aria-hidden="true" />
                )}
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>
    ) : null;

  const effectiveDataExchange =
    config?.dataExchange ??
    (config?.entityTypeKey ? { entityKey: config.entityTypeKey } : undefined);

  const hasCompactKpiStrip = Boolean(
    config?.kpiCards && config.kpiStyle === "compact" && isStatGridItemsArray(config.kpiCards),
  );
  const hasSummaryContent = Boolean(effectiveSummaryContent);
  const isSummaryCollapsible = Boolean(
    config?.kpiCollapsible ||
    config?.defaultSummaryCollapsed !== undefined ||
    props.defaultSummaryCollapsed !== undefined ||
    hasSummaryContent,
  );
  const hostSummaryToggleInTabs =
    (hasCompactKpiStrip || hasSummaryContent) && isSummaryCollapsible && hasUnderlineTabsRow;

  const createSavedViewButton = config?.onCreateSavedView ? (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={config.onCreateSavedView}
      aria-label={t("crud.savedViews.create", { defaultValue: "Save current view" })}
      title={t("crud.savedViews.create", { defaultValue: "Save current view" })}
      data-testid="crud-create-saved-view"
      className="h-7 w-7 shrink-0 text-nx-ink-2 hover:bg-nx-hover hover:text-nx-ink"
    >
      <Plus className="size-3.5" aria-hidden="true" />
    </Button>
  ) : undefined;

  const savedViewMenuContent = (
    <DropdownMenuContent align="end" className="min-w-[220px]">
      <DropdownMenuLabel className="text-xs text-nx-ink-3">
        {t("crud.savedViews.title", { defaultValue: "Saved views" })}
      </DropdownMenuLabel>
      <DropdownMenuSeparator />
      {config?.savedViews?.map((view) => {
        const isSelected = activeSavedView?.id === view.id;
        return (
          <DropdownMenuItem
            key={view.id}
            onClick={() => handleSelectSavedView(view)}
            className={cn(
              "flex items-center justify-between gap-2 text-xs",
              isSelected && "bg-nx-accent-wash font-semibold text-nx-accent",
            )}
          >
            <span className="flex min-w-0 items-center gap-2">
              <Bookmark
                className={cn("size-3.5 shrink-0", isSelected ? "text-nx-accent" : "text-nx-ink-3")}
                aria-hidden="true"
              />
              <span className="truncate">{view.label}</span>
            </span>
            <span className="flex shrink-0 items-center gap-1.5">
              {isInitialLoading && typeof view.count === "number" ? (
                <Skeleton shape="chip" className="h-4 w-7" />
              ) : (
                typeof view.count === "number" &&
                Number.isFinite(view.count) && (
                  <Badge
                    variant="neutral"
                    className="rounded-full px-1.5 py-0 text-[11px] tabular-nums"
                  >
                    {view.count.toLocaleString(intlLocale)}
                  </Badge>
                )
              )}
              {isSelected && (
                <Check className="size-3.5 shrink-0 text-nx-accent" aria-hidden="true" />
              )}
            </span>
          </DropdownMenuItem>
        );
      })}
      {(config?.onCreateSavedView || config?.onManageSavedViews) && (
        <>
          <DropdownMenuSeparator />
          {config?.onCreateSavedView && (
            <DropdownMenuItem onClick={config.onCreateSavedView} className="gap-2 text-xs">
              <Plus className="size-3.5 text-nx-ink-3" aria-hidden="true" />
              <span>{t("crud.savedViews.create", { defaultValue: "Save current view" })}</span>
            </DropdownMenuItem>
          )}
          {config?.onManageSavedViews && (
            <DropdownMenuItem onClick={config.onManageSavedViews} className="gap-2 text-xs">
              <Settings2 className="size-3.5 text-nx-ink-3" aria-hidden="true" />
              <span>{t("crud.savedViews.manage", { defaultValue: "Manage saved views" })}</span>
            </DropdownMenuItem>
          )}
        </>
      )}
    </DropdownMenuContent>
  );

  const savedViewsUnderlineMenuNode =
    hasUnderlineTabsRow &&
    !renderSavedViewsAsTabs &&
    (hasSavedViews || Boolean(config?.onCreateSavedView) || Boolean(config?.onManageSavedViews)) ? (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            data-testid="crud-saved-views-trigger"
            className="h-7 gap-1.5 px-2 text-xs font-medium text-nx-ink-2 hover:bg-nx-hover hover:text-nx-ink"
          >
            <Bookmark className="size-3.5 shrink-0 text-nx-ink-3" aria-hidden="true" />
            <span>{t("crud.savedViews.title", { defaultValue: "Saved views" })}</span>
          </Button>
        </DropdownMenuTrigger>
        {savedViewMenuContent}
      </DropdownMenu>
    ) : null;

  const underlineTrailingAction = (() => {
    const showSummaryToggle = hostSummaryToggleInTabs && summaryCollapsed;
    const trailingSavedViews =
      savedViewsUnderlineMenuNode ?? (renderSavedViewsAsTabs ? createSavedViewButton : undefined);
    if (!showSummaryToggle && !trailingSavedViews) return undefined;
    return (
      <div className="flex items-center gap-1">
        {showSummaryToggle && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            data-testid="crud-summary-toggle"
            aria-expanded={false}
            onClick={() => handleSummaryCollapsedChange(false)}
            className="h-7 gap-1.5 px-2 text-xs font-medium text-nx-ink-2 hover:bg-nx-hover hover:text-nx-ink"
          >
            <BarChart3 className="size-3.5 shrink-0 text-nx-ink-3" aria-hidden="true" />
            <span>{t("crud.kpi.summary", { defaultValue: "Summary" })}</span>
            <ChevronDown className="size-3.5 shrink-0 text-nx-ink-3" aria-hidden="true" />
          </Button>
        )}
        {trailingSavedViews}
      </div>
    );
  })();

  const underlineMobileTrailingAction = (() => {
    const showMobileSummary = hostSummaryToggleInTabs;
    if (!showMobileSummary && !mobileViewSwitcherNode) return undefined;
    return (
      <>
        {showMobileSummary && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            data-testid="crud-mobile-summary-toggle"
            aria-expanded={!summaryCollapsed}
            aria-label={t("crud.kpi.summary", { defaultValue: "Summary" })}
            onClick={() => handleSummaryCollapsedChange(!summaryCollapsed)}
            className={cn(
              "h-9 w-9 shrink-0 p-0 border-nx-line bg-nx-surface text-nx-ink-2 hover:bg-nx-hover hover:text-nx-ink",
              !summaryCollapsed && "border-nx-accent bg-nx-accent-wash text-nx-accent",
            )}
          >
            <BarChart3 className="size-4" aria-hidden="true" />
          </Button>
        )}
        {mobileViewSwitcherNode}
      </>
    );
  })();

  const savedViewSelectorNode =
    hasSavedViews && !hasUnderlineTabsRow ? (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="sm"
            data-testid="crud-saved-views-trigger"
            className="h-8 gap-1.5 border-nx-line bg-nx-ground px-2.5 text-xs text-nx-ink hover:bg-nx-hover"
          >
            <Bookmark className="size-3.5 shrink-0 text-nx-ink-3" aria-hidden="true" />
            <span className="hidden text-nx-ink-3 sm:inline">
              {t("crud.savedViews.label", { defaultValue: "Saved view" })}
            </span>
            <span className="max-w-[140px] truncate font-semibold text-nx-ink">
              {activeSavedView?.label ??
                t("crud.savedViews.selectPlaceholder", { defaultValue: "Select view" })}
            </span>
            <ChevronDown className="size-3.5 shrink-0 text-nx-ink-3" aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        {savedViewMenuContent}
      </DropdownMenu>
    ) : null;

  const ownsBulkBarInTable = isIntegratedToolbar && isTableViewMode;

  const showToolbarDataExchange = Boolean(
    config?.hidePageHeader && effectiveDataExchange && !effectiveDataExchange.hideToolbarActions,
  );
  const showIntegratedDensityToggle = false;
  const showToolbarViewSwitcher =
    (effectiveViewSwitchPosition === "toolbar" || effectiveViewSwitchPosition === "both") &&
    availableViewModes.length > 1;

  const integratedDensityButton = null;

  const renderRowActionButtons = (row: any) => {
    if (config?.renderActions) {
      return config.renderActions(row as T);
    }
    if (!actions || actions.length === 0) return null;
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        {actions
          .filter((a) => !a.show || a.show(row))
          .map((action, idx) => (
            <Button
              key={idx}
              variant={action.variant === "destructive" ? "destructive" : "outline"}
              size="sm"
              disabled={action.loading || action.disabled?.(row)}
              onClick={() => action.onClick?.(row)}
            >
              {action.label}
            </Button>
          ))}
      </div>
    );
  };

  return (
    // The settings-driven rhythm rides the ONE --spacing-unit the applicator
    // writes — the per-size space-y switch collapsed into it.
    <div
      className="flex min-w-0 flex-col"
      style={{
        gap:
          isIntegratedToolbar || config?.kpiStyle === "compact"
            ? "calc(var(--spacing-unit) * 1.25)"
            : "calc(var(--spacing-unit) * 1.5)",
      }}
    >
      {/* Hidden CSV file input when CSV import is enabled */}
      {config?.bulkOptions?.enableCsvImport && (
        <input
          ref={csvInputRef}
          type="file"
          accept=".csv,text/csv"
          tabIndex={-1}
          aria-label={t("common.importCsv", { defaultValue: "Import CSV" })}
          className="hidden"
          onChange={handleCsvImportFile}
        />
      )}

      {/* The one page header. It owns the icon tile, the h1 and the description
          measure; the action cluster rides its actions slot, so a list page and
          a record page open identically. */}
      {!config?.hidePageHeader && !isEmbeddedSurface && !isTableFocusMode && (
        <PageHeader
          className="mb-0"
          compact={isIntegratedToolbar}
          icon={getPageIcon()}
          title={title}
          description={subtitle}
          actions={
            <>
              {(effectiveViewSwitchPosition === "header" ||
                effectiveViewSwitchPosition === "both") &&
                renderViewSwitcher()}
              {effectiveDataExchange && !effectiveDataExchange.hideToolbarActions && (
                <DataExchangeToolbarActions
                  entityKey={effectiveDataExchange.entityKey}
                  enableMultiSheetMigration={effectiveDataExchange.enableMultiSheetMigration}
                  multiSheetEntityKeys={effectiveDataExchange.multiSheetEntityKeys}
                  activeSearch={effectiveDataExchange.activeSearch ?? viewModel.searchValue}
                  activeFilters={effectiveDataExchange.activeFilters}
                  onImportComplete={() => viewModel.refresh()}
                  onOverlayOpenChange={setIsDataExchangeOpen}
                />
              )}
              {config?.bulkOptions?.enableCsvExport && (
                <Button
                  type="button"
                  variant="outline"
                  size={getButtonSize()}
                  onClick={handleCsvExport}
                  className="flex-1 sm:flex-none"
                >
                  <Download className="me-2 h-4 w-4" aria-hidden="true" />
                  {t("common.exportCsv", { defaultValue: "CSV" })}
                </Button>
              )}
              {config?.bulkOptions?.enableCsvImport && effectivePermissions.canCreate && (
                <Button
                  type="button"
                  variant="outline"
                  size={getButtonSize()}
                  onClick={() => csvInputRef.current?.click()}
                  className="flex-1 sm:flex-none"
                >
                  <Upload className="me-2 h-4 w-4" aria-hidden="true" />
                  {t("common.importCsv", { defaultValue: "Import CSV" })}
                </Button>
              )}
              {config?.bulkOptions?.enablePdfPrint && (
                <Button
                  type="button"
                  variant="outline"
                  size={getButtonSize()}
                  onClick={handlePdfPrint}
                  className="flex-1 sm:flex-none"
                >
                  <Printer className="me-2 h-4 w-4" aria-hidden="true" />
                  {t("common.printPdf", { defaultValue: "Print / PDF" })}
                </Button>
              )}
              {config?.customActions
                ?.filter(
                  (action) =>
                    !action.requiredPermission || hasPermission(action.requiredPermission),
                )
                .map((action, index) => {
                  const buttonNode = (
                    <Button
                      key={action.tooltip ? undefined : index}
                      onClick={() => handleCustomAction(action)}
                      variant={action.variant || "default"}
                      size={getButtonSize()}
                      className={cn(
                        action.tooltip ? "w-full sm:w-auto" : "flex-1 sm:flex-none",
                        action.className,
                      )}
                      loading={action.loading}
                      disabled={action.disabled}
                    >
                      {!action.loading && action.icon && (
                        <span className="me-2" aria-hidden="true">
                          {action.icon}
                        </span>
                      )}
                      {action.label}
                    </Button>
                  );

                  if (!action.tooltip) {
                    return buttonNode;
                  }

                  return (
                    <TooltipProvider key={index} delayDuration={200}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span
                            className="inline-flex flex-1 sm:flex-none"
                            // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
                            tabIndex={action.disabled ? 0 : undefined}
                          >
                            {buttonNode}
                          </span>
                        </TooltipTrigger>
                        <TooltipContent>{action.tooltip}</TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  );
                })}
              {!ownsBulkBarInTable &&
                config?.enableBulkActions === true &&
                viewModel.selectedItems.length > 0 &&
                permittedBulkActions.map((action, index) => {
                  const meetsMin =
                    !action.minItems || viewModel.selectedItems.length >= action.minItems;
                  const meetsMax =
                    !action.maxItems || viewModel.selectedItems.length <= action.maxItems;
                  const enabled = meetsMin && meetsMax;

                  return (
                    <Button
                      key={index}
                      onClick={() => handleBulkAction(action, viewModel.selectedItems)}
                      variant={action.variant || "outline"}
                      size={getButtonSize()}
                      className="flex-1 sm:flex-none"
                      disabled={!enabled}
                    >
                      {action.icon && (
                        <span className="me-2" aria-hidden="true">
                          {action.icon}
                        </span>
                      )}
                      {action.label.replace("{count}", viewModel.selectedItems.length.toString())}
                    </Button>
                  );
                })}
              {!ownsBulkBarInTable &&
                config?.enableBulkActions === true &&
                viewModel.selectedItems.length > 0 && (
                  <Button
                    onClick={() => viewModel.setSelectedItems([])}
                    variant="outline"
                    size={getButtonSize()}
                    className="flex-1 sm:flex-none"
                  >
                    {t("common.clearSelection")}
                  </Button>
                )}
              {(ownsBulkBarInTable ||
                !config ||
                config.enableBulkActions !== true ||
                viewModel.selectedItems.length === 0) &&
                !config?.hideActionButtons && (
                  <>
                    <Button
                      onClick={viewModel.refresh}
                      variant="outline"
                      size={isIntegratedToolbar ? "sm" : getButtonSize()}
                      className="flex-1 sm:flex-none"
                    >
                      {t("common.refresh")}
                    </Button>
                    {/* No className: the primary variant IS the primary treatment. */}
                    {showAddButton && (
                      <Button
                        onClick={handleCreateClick}
                        className="flex-1 sm:flex-none"
                        size={isIntegratedToolbar ? "sm" : getButtonSize()}
                      >
                        <Plus className="me-1.5 h-3.5 w-3.5" aria-hidden="true" />
                        {t("common.add")}
                      </Button>
                    )}
                  </>
                )}
            </>
          }
        />
      )}

      {/* Legacy View Switcher & Toolbar (preserved when integratedToolbar is not active) */}
      {!isIntegratedToolbar &&
        ((config?.hidePageHeader &&
          (availableViewModes.length > 1 ||
            (effectiveDataExchange && !effectiveDataExchange.hideToolbarActions))) ||
          config?.toolbarContent ||
          savedViewSelectorNode ||
          effectiveViewSwitchPosition === "toolbar" ||
          effectiveViewSwitchPosition === "both") && (
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex flex-wrap items-center gap-2 min-w-0 basis-full sm:basis-auto sm:flex-1">
              {savedViewSelectorNode}
              {config?.toolbarContent}
            </div>
            {showToolbarDataExchange && (
              <div className="flex items-center gap-2 sm:ms-auto">
                <DataExchangeToolbarActions
                  entityKey={effectiveDataExchange!.entityKey}
                  enableMultiSheetMigration={effectiveDataExchange!.enableMultiSheetMigration}
                  multiSheetEntityKeys={effectiveDataExchange!.multiSheetEntityKeys}
                  activeSearch={effectiveDataExchange!.activeSearch ?? viewModel.searchValue}
                  activeFilters={effectiveDataExchange!.activeFilters}
                  onImportComplete={() => viewModel.refresh()}
                  onOverlayOpenChange={setIsDataExchangeOpen}
                />
              </div>
            )}
            {(effectiveViewSwitchPosition === "toolbar" ||
              effectiveViewSwitchPosition === "both") &&
              renderViewSwitcher("max-w-full sm:ms-auto")}
          </div>
        )}

      {/* Custom header content */}
      {config?.customHeaderContent && !isTableFocusMode && (
        <div className={isIntegratedToolbar ? undefined : "mb-6"}>{config.customHeaderContent}</div>
      )}

      {/* Optional KPI summary strip or custom collapsible Summary panel */}
      {(hasSummaryContent || config?.kpiCards) && !isTableFocusMode && (
        <div>
          {hasSummaryContent &&
            (hostSummaryToggleInTabs ? (
              !summaryCollapsed ? (
                <div
                  data-testid="crud-summary-panel"
                  className="overflow-hidden rounded-nx-md border border-nx-line bg-nx-surface"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-nx-line px-3 py-1.5">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-nx-ink-2">
                      <BarChart3 className="size-3.5 text-nx-ink-3" aria-hidden="true" />
                      <span>{t("crud.kpi.summary", { defaultValue: "Summary" })}</span>
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      data-testid="crud-summary-collapse"
                      aria-expanded={true}
                      aria-label={t("crud.kpi.collapse", {
                        defaultValue: "Collapse key figures",
                      })}
                      onClick={() => handleSummaryCollapsedChange(true)}
                      className="h-6 gap-1 px-1.5 text-xs text-nx-ink-2 hover:bg-nx-hover hover:text-nx-ink"
                    >
                      <ChevronUp className="size-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                  <div className="px-3 py-2.5">{effectiveSummaryContent}</div>
                </div>
              ) : null
            ) : (
              <div
                data-testid="crud-summary-panel"
                className="overflow-hidden rounded-nx-md border border-nx-line bg-nx-surface"
              >
                <div className="flex items-center justify-between gap-2 px-3 py-1.5">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-nx-ink-2">
                    <BarChart3 className="size-3.5 text-nx-ink-3" aria-hidden="true" />
                    <span>{t("crud.kpi.summary", { defaultValue: "Summary" })}</span>
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    data-testid="crud-summary-toggle"
                    aria-expanded={!summaryCollapsed}
                    onClick={() => handleSummaryCollapsedChange(!summaryCollapsed)}
                    className="h-6 gap-1 px-1.5 text-xs text-nx-ink-2 hover:bg-nx-hover hover:text-nx-ink"
                  >
                    {summaryCollapsed ? (
                      <ChevronDown className="size-3.5" aria-hidden="true" />
                    ) : (
                      <ChevronUp className="size-3.5" aria-hidden="true" />
                    )}
                  </Button>
                </div>
                {!summaryCollapsed && (
                  <div className="border-t border-nx-line px-3 py-2.5">
                    {effectiveSummaryContent}
                  </div>
                )}
              </div>
            ))}
          {config?.kpiCards &&
            (config.kpiStyle === "compact" && isStatGridItemsArray(config.kpiCards) ? (
              <KpiCompactStrip
                items={config.kpiCards}
                loading={isInitialLoading}
                collapsible={isSummaryCollapsible}
                defaultCollapsed={Boolean(initialSummaryCollapsed)}
                collapsed={hostSummaryToggleInTabs ? summaryCollapsed : undefined}
                hideCollapsedPlaceholder={hostSummaryToggleInTabs}
                onCollapsedChange={handleSummaryCollapsedChange}
              />
            ) : isStatGridItemsArray(config.kpiCards) ? (
              <StatGrid
                items={config.kpiCards}
                loading={isInitialLoading}
                columns={
                  config.kpiCards.length === 5
                    ? 5
                    : config.kpiCards.length === 3
                      ? 3
                      : config.kpiCards.length === 2
                        ? 2
                        : 4
                }
              />
            ) : isStatGridProps(config.kpiCards) ? (
              <StatGrid {...config.kpiCards} loading={isInitialLoading} />
            ) : isInitialLoading ? (
              <KpiRowSkeleton count={4} compact={config.kpiStyle === "compact"} />
            ) : (
              <>{config.kpiCards}</>
            ))}
        </div>
      )}

      {/* Optional counted status filter tabs or underline saved views */}
      {!isTableFocusMode && hasStatusTabs ? (
        <CrudStatusTabs
          tabs={config!.statusTabs!}
          loading={isInitialLoading}
          activeKey={config!.activeStatusTab ?? config!.statusTabs![0].key}
          onChange={(key) => config!.onStatusTabChange?.(key)}
          variant={config?.statusTabsVariant ?? "pills"}
          trailingAction={
            hasUnderlineTabsRow
              ? underlineTrailingAction
              : !hasSavedViews
                ? createSavedViewButton
                : undefined
          }
          mobileTrailingAction={hasUnderlineTabsRow ? underlineMobileTrailingAction : undefined}
          onCreateSavedView={config?.onCreateSavedView}
          onManageSavedViews={config?.onManageSavedViews}
        />
      ) : !isTableFocusMode && renderSavedViewsAsTabs ? (
        <CrudStatusTabs
          tabs={config!.savedViews!.map((view) => ({
            key: view.id,
            label: view.label,
            count: view.count,
          }))}
          loading={isInitialLoading}
          activeKey={activeSavedView?.id ?? config!.savedViews![0].id}
          onChange={(key) => {
            const matched = config?.savedViews?.find((view) => view.id === key);
            if (matched) {
              handleSelectSavedView(matched);
            }
          }}
          variant="underline"
          trailingAction={underlineTrailingAction}
          mobileTrailingAction={underlineMobileTrailingAction}
          onCreateSavedView={config?.onCreateSavedView}
          onManageSavedViews={config?.onManageSavedViews}
        />
      ) : null}

      {/* Unified Integrated Toolbar above non-table views (Table mode docks cleanly inside DataGridToolbar) */}
      {isIntegratedToolbar &&
        !isTableViewMode &&
        (Boolean(search) ||
          Boolean(savedViewSelectorNode) ||
          Boolean(config?.toolbarContent) ||
          showToolbarDataExchange ||
          showIntegratedDensityToggle ||
          showToolbarViewSwitcher) && (
          <div
            role="toolbar"
            aria-label={t("crud.toolbar.ariaLabel", { defaultValue: "Workspace toolbar" })}
            data-testid="crud-integrated-toolbar"
            className="flex flex-col gap-2 rounded-nx-lg border border-nx-line bg-nx-surface p-2 sm:min-h-[44px] sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-3 sm:py-1.5"
          >
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
              {savedViewSelectorNode}
              {search && (
                <div className="relative min-w-0 flex-1 basis-full sm:basis-auto sm:min-w-[180px] sm:max-w-xs">
                  <Search
                    className="pointer-events-none absolute start-2.5 top-1/2 size-3.5 -translate-y-1/2 text-nx-ink-3"
                    aria-hidden="true"
                  />
                  <Input
                    ref={activeSearchInputRef}
                    value={integratedSearchTerm}
                    onChange={(e) => {
                      const nextValue = e.target.value;
                      setIntegratedSearchTerm(nextValue);
                      if (integratedDebounceMs === 0) {
                        setLastIntegratedEmitted(nextValue);
                        search.onChange?.(nextValue);
                      }
                    }}
                    placeholder={
                      search.placeholder ??
                      t("crud.toolbar.searchPlaceholder", { defaultValue: "Search..." })
                    }
                    aria-label={
                      search.placeholder ??
                      t("crud.toolbar.searchPlaceholder", { defaultValue: "Search..." })
                    }
                    className="h-8 ps-8 pe-7 text-xs md:text-xs"
                  />
                  {integratedSearchTerm && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        setIntegratedSearchTerm("");
                        setLastIntegratedEmitted("");
                        search.onChange?.("");
                      }}
                      aria-label={t("common.clear", { defaultValue: "Clear" })}
                      className="absolute end-1 top-1/2 h-6 w-6 -translate-y-1/2 rounded-nx-sm p-0 text-nx-ink-3 hover:bg-transparent hover:text-nx-ink active:shadow-none focus-visible:outline-none focus-visible:shadow-nx-focus"
                    >
                      <X className="size-3.5" aria-hidden="true" />
                    </Button>
                  )}
                </div>
              )}
              {config?.toolbarContent && (
                <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                  {config.toolbarContent}
                </div>
              )}
            </div>

            {(showToolbarDataExchange ||
              showIntegratedDensityToggle ||
              showToolbarViewSwitcher) && (
              <div className="flex flex-wrap items-center justify-between gap-1.5 sm:ms-auto sm:justify-end">
                {showToolbarDataExchange && (
                  <DataExchangeToolbarActions
                    entityKey={effectiveDataExchange!.entityKey}
                    enableMultiSheetMigration={effectiveDataExchange!.enableMultiSheetMigration}
                    multiSheetEntityKeys={effectiveDataExchange!.multiSheetEntityKeys}
                    activeSearch={effectiveDataExchange!.activeSearch ?? viewModel.searchValue}
                    activeFilters={effectiveDataExchange!.activeFilters}
                    onImportComplete={() => viewModel.refresh()}
                    onOverlayOpenChange={setIsDataExchangeOpen}
                  />
                )}
                {integratedDensityButton}
                {showToolbarViewSwitcher && renderViewSwitcher("max-w-full")}
              </div>
            )}
          </div>
        )}

      {/* Non-destructive error banner when background refresh fails while existing items remain visible */}
      {viewModel.error && viewModel.items.length > 0 && (
        <Alert variant="destructive" className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <AlertDescription className="text-sm">{viewModel.error}</AlertDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={viewModel.refresh}
            className="shrink-0"
          >
            <RefreshCw className="me-1.5 h-3.5 w-3.5" aria-hidden="true" />
            {t("common.retry", { defaultValue: "Retry" })}
          </Button>
        </Alert>
      )}

      {(() => {
        const activeViewBody =
          activeViewMode === "CardGrid" ? (
            <CrudCardGridSection
              items={viewModel.items || []}
              columns={columns}
              loading={isInitialLoading}
              renderCardGridItem={config?.renderCardGridItem as any}
              renderRowActionButtons={renderRowActionButtons}
              cardGridClassName={config?.cardGridClassName}
              getCardClassName={config?.getCardClassName as any}
              emptyState={emptyState}
              emptyLabel={t("common.noData")}
            />
          ) : activeViewMode === "Kanban" ? (
            config?.customKanbanContent ? (
              isInitialLoading ? (
                <LoadingRegion loading={true} testId="crud-kanban-loading">
                  <KanbanSkeleton />
                </LoadingRegion>
              ) : (
                <>{config.customKanbanContent}</>
              )
            ) : config?.workflowKanbanConfig ? (
              <GenericWorkflowKanban
                config={
                  isIntegratedToolbar
                    ? {
                        ...config.workflowKanbanConfig,
                        hideToolbar: true,
                      }
                    : config.workflowKanbanConfig
                }
                items={viewModel.items || []}
                loading={isInitialLoading}
                renderRowActionButtons={renderRowActionButtons}
                columns={columns}
                emptyState={emptyState}
                emptyLabel={t("common.noData")}
              />
            ) : (
              (() => {
                const groupKey =
                  config?.kanbanGroupField ||
                  columns.find((c) => /status|state|stage|phase|category|type/i.test(c.key))?.key ||
                  columns[0]?.key ||
                  "status";

                const legacyStages: WorkflowKanbanStageConfig[] =
                  config?.kanbanColumns && config.kanbanColumns.length > 0
                    ? config.kanbanColumns.map((col) => ({
                        stageKey: col.value,
                        label: col.label,
                        colorClass: col.colorClass,
                        swatchClass: col.dotClass,
                        headerClass: col.headerClass,
                        columnClass: col.columnClass,
                        icon: col.icon,
                        headerSummary: col.summary as any,
                      }))
                    : Array.from(
                        new Set(
                          (viewModel.items || []).map((item: any) => {
                            const raw = item?.[groupKey];
                            return raw === null || raw === undefined || raw === ""
                              ? "Unassigned"
                              : String(raw);
                          }),
                        ),
                      ).map((key) => ({
                        stageKey: String(key),
                        label: String(key),
                      }));

                const legacyKanbanConfig: WorkflowKanbanConfig<any> = {
                  stages:
                    legacyStages.length > 0 ? legacyStages : [{ stageKey: "All", label: "All" }],
                  stageField: groupKey,
                  onMoveItem: (item: any, targetStageKey: string) => {
                    if (config?.onKanbanItemMove) {
                      config.onKanbanItemMove(item, targetStageKey);
                    }
                  },
                  renderCard: config?.renderKanbanCard as any,
                  getItemDisplayName: config?.getItemDisplayName as any,
                  ...(isIntegratedToolbar ? { hideToolbar: true } : {}),
                };

                return (
                  <GenericWorkflowKanban
                    config={legacyKanbanConfig}
                    items={viewModel.items || []}
                    loading={isInitialLoading}
                    renderRowActionButtons={renderRowActionButtons}
                    columns={columns}
                    emptyState={emptyState}
                    emptyLabel={t("common.noData")}
                  />
                );
              })()
            )
          ) : activeViewMode === "Calendar" ? (
            <CrudCalendarSection
              items={viewModel.items || []}
              columns={columns}
              loading={isInitialLoading}
              calendarDateField={config?.calendarDateField}
              calendarGroupFormatter={config?.calendarGroupFormatter as any}
              renderCalendarItem={config?.renderCalendarItem as any}
              renderRowActionButtons={renderRowActionButtons}
              emptyState={emptyState}
              emptyLabel={t("common.noData")}
              calendarLayout={config?.calendarLayout}
              calendarMonth={config?.calendarMonth}
              onCalendarMonthChange={config?.onCalendarMonthChange}
              timeZone={config?.calendarTimeZone}
            />
          ) : activeViewMode === "SplitPane" ? (
            <CrudSplitPaneSection
              items={viewModel.items || []}
              columns={columns}
              selectedId={splitSelectedId}
              onSelectId={setSplitSelectedId}
              loading={isInitialLoading}
              renderSplitListItem={config?.renderSplitListItem as any}
              renderSplitDetail={config?.renderSplitDetail as any}
              renderRowActionButtons={renderRowActionButtons}
              getItemDisplayName={config?.getItemDisplayName as any}
              defaultTitle={title}
              emptyState={emptyState}
              emptyLabel={t("common.noData")}
            />
          ) : (
            (() => {
              const currentItems: any[] = viewModel.items || [];
              const explicitSelectedSplitItem =
                activeSplitRowId != null
                  ? (currentItems.find((r) => String(r?.id) === String(activeSplitRowId)) ?? null)
                  : null;
              const desktopInspectorItem =
                explicitSelectedSplitItem ??
                (config?.autoSelectFirstInSplit !== false ? (currentItems[0] ?? null) : null);
              const tableColumns =
                isOperationalSplit && !isBelowLg
                  ? columns.filter((col) => !col.hideWhenSplit)
                  : columns;

              const resolveSplitItemTitle = (item: any): string => {
                if (config?.getItemDisplayName) {
                  return config.getItemDisplayName(item);
                }
                const primaryCol = columns[0];
                return String(
                  (primaryCol ? item?.[primaryCol.key] : undefined) ??
                    item?.name ??
                    item?.title ??
                    item?.id ??
                    title,
                );
              };

              const renderOperationalInspectorBody = (item: any, includeHeader = true) => {
                if (config?.renderSplitDetail) {
                  return config.renderSplitDetail(item, renderRowActionButtons(item));
                }
                return (
                  <div className="space-y-4">
                    {includeHeader && (
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-nx-line pb-3">
                        <h3 className="min-w-0 truncate text-base font-semibold text-nx-ink">
                          {resolveSplitItemTitle(item)}
                        </h3>
                        {renderRowActionButtons(item)}
                      </div>
                    )}
                    <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {columns.map((col, idx) => {
                        const detailRaw = item?.[col.key];
                        return (
                          <div
                            key={col.key}
                            className="rounded-nx-md border border-nx-line bg-nx-raised p-2.5 text-sm"
                          >
                            <dt className="text-xs text-nx-ink-3">{col.label}</dt>
                            <dd
                              className={cn(
                                "mt-1 break-words font-medium text-nx-ink",
                                (col.numeric || typeof detailRaw === "number") && "tabular-nums",
                                col.align === "end" && "text-end",
                                col.align === "center" && "text-center",
                              )}
                            >
                              {col.render
                                ? col.render(detailRaw, item, idx)
                                : String(detailRaw ?? "—")}
                            </dd>
                          </div>
                        );
                      })}
                    </dl>
                  </div>
                );
              };

              const hasPriorityTiers = columns.some(
                (col) => Boolean(col.priority) || Boolean(col.defaultHidden),
              );
              const integratedLeadingNode =
                isIntegratedToolbar && (savedViewSelectorNode || config?.toolbarContent) ? (
                  <>
                    {savedViewSelectorNode}
                    {config?.toolbarContent}
                  </>
                ) : undefined;
              const integratedTrailingNode =
                isIntegratedToolbar &&
                (showToolbarDataExchange ||
                  integratedDensityButton ||
                  showToolbarViewSwitcher ||
                  recordExperienceConfig) ? (
                  <>
                    {showToolbarDataExchange && (
                      <DataExchangeToolbarActions
                        entityKey={effectiveDataExchange!.entityKey}
                        enableMultiSheetMigration={effectiveDataExchange!.enableMultiSheetMigration}
                        multiSheetEntityKeys={effectiveDataExchange!.multiSheetEntityKeys}
                        activeSearch={effectiveDataExchange!.activeSearch ?? viewModel.searchValue}
                        activeFilters={effectiveDataExchange!.activeFilters}
                        onImportComplete={() => viewModel.refresh()}
                        onOverlayOpenChange={setIsDataExchangeOpen}
                      />
                    )}
                    {recordExperienceConfig && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        data-testid="crud-record-display-trigger"
                        onClick={() => setRecordPrefsOpen(true)}
                        className="h-8 gap-1.5 text-xs"
                      >
                        <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {t("recordExperience.toolbarTrigger", { defaultValue: "Record display" })}
                        </span>
                      </Button>
                    )}
                    {integratedDensityButton}
                    {showToolbarViewSwitcher && renderViewSwitcher("max-w-full")}
                  </>
                ) : undefined;

              const integratedTableProps: Partial<TanStackCrudTableProps<any>> = {};
              if (isIntegratedToolbar) {
                integratedTableProps.toolbarTestId = "crud-integrated-toolbar";
                integratedTableProps.hideToolbar = false;
                integratedTableProps.toolbarLeading = integratedLeadingNode;
                integratedTableProps.toolbarTrailing = integratedTrailingNode;
                integratedTableProps.enableDensityToggle = Boolean(config?.enableDensityToggle);
                if (tableDensityOverride !== undefined) {
                  integratedTableProps.density = tableDensityOverride;
                }
                integratedTableProps.onDensityChange = setTableDensityOverride;
                const refreshFn =
                  config?.customTableProps?.onRefresh ??
                  (typeof viewModel?.refreshItems === "function"
                    ? () => {
                        void viewModel.refreshItems();
                      }
                    : typeof viewModel?.refresh === "function"
                      ? () => {
                          void viewModel.refresh();
                        }
                      : undefined);
                if (refreshFn) {
                  integratedTableProps.onRefresh = refreshFn;
                }
                const exportFn =
                  config?.customTableProps?.onExport ??
                  (config?.bulkOptions?.enableCsvExport ? handleCsvExport : undefined);
                if (exportFn) {
                  integratedTableProps.onExport = exportFn;
                }
                const openSavedViewsFn =
                  config?.customTableProps?.onOpenSavedViews ?? config?.onManageSavedViews;
                if (openSavedViewsFn) {
                  integratedTableProps.onOpenSavedViews = openSavedViewsFn;
                }
              } else if (config?.enableDensityToggle !== undefined) {
                integratedTableProps.enableDensityToggle = config.enableDensityToggle;
                if (tableDensityOverride !== undefined) {
                  integratedTableProps.density = tableDensityOverride;
                }
                integratedTableProps.onDensityChange = setTableDensityOverride;
              }
              const effectiveToolbarFilters =
                config?.customTableProps?.toolbarFilters ??
                props.toolbarFilters ??
                config?.toolbarFilters;
              if (effectiveToolbarFilters !== undefined) {
                integratedTableProps.toolbarFilters = effectiveToolbarFilters;
              }
              const effectiveToolbarActiveFilterCount =
                config?.customTableProps?.toolbarActiveFilterCount ??
                props.toolbarActiveFilterCount ??
                config?.toolbarActiveFilterCount;
              if (effectiveToolbarActiveFilterCount !== undefined) {
                integratedTableProps.toolbarActiveFilterCount = effectiveToolbarActiveFilterCount;
              }
              const effectiveToolbarAppliedFilters =
                config?.customTableProps?.toolbarAppliedFilters ??
                props.toolbarAppliedFilters ??
                config?.toolbarAppliedFilters;
              if (effectiveToolbarAppliedFilters !== undefined) {
                integratedTableProps.toolbarAppliedFilters = effectiveToolbarAppliedFilters;
              }
              if (config?.enableColumnResizing !== undefined) {
                integratedTableProps.enableColumnResizing = config.enableColumnResizing;
              }
              if (config?.enableFocusMode !== undefined) {
                integratedTableProps.enableFocusMode = config.enableFocusMode;
                integratedTableProps.focusMode = isTableFocusMode;
                integratedTableProps.onFocusModeChange = setIsTableFocusMode;
              }
              if (isEmbeddedSurface) {
                integratedTableProps.embedded = true;
              }
              if (
                hasPriorityTiers &&
                config?.customTableProps?.enableResponsiveColumns === undefined
              ) {
                integratedTableProps.enableResponsiveColumns = true;
              }
              if (ownsBulkBarInTable && config?.enableBulkActions === true) {
                if (wrappedTableBulkActions.length > 0) {
                  integratedTableProps.bulkActions = wrappedTableBulkActions;
                }
                integratedTableProps.onClearSelection = () => viewModel.setSelectedItems([]);
              }

              const customTableProps = config?.customTableProps;
              const hasViewModelSort = typeof viewModel?.handleSortChange === "function";
              const resolvedSortColumn = isClientSideSorting
                ? undefined
                : (customTableProps?.sortColumn ??
                  (hasViewModelSort ? viewModel.sortBy : undefined));
              const resolvedSortDirection = isClientSideSorting
                ? undefined
                : (customTableProps?.sortDirection ??
                  (hasViewModelSort ? viewModel.sortDirection : undefined));
              const resolvedOnSortChange = isClientSideSorting
                ? undefined
                : (customTableProps?.onSortChange ??
                  (hasViewModelSort ? viewModel.handleSortChange : undefined));

              const effectiveRenderDetailDrawer =
                props.renderDetailDrawer ?? config?.renderDetailDrawer;
              const explicitOnRowClick = props.onRowClick ?? config?.onRowClick;
              const customTableOnRowClick = customTableProps?.onRowClick;
              const hasRowClick = Boolean(
                isOperationalSplit ||
                effectiveRenderDetailDrawer ||
                recordExperienceConfig ||
                explicitOnRowClick ||
                customTableOnRowClick,
              );
              const mergedOnRowClick = hasRowClick
                ? (row: any) => {
                    if (isOperationalSplit) {
                      handleOperationalRowClick(row);
                    }
                    if (recordExperienceConfig) {
                      openRecordForView(row as T);
                    } else if (effectiveRenderDetailDrawer) {
                      setDetailDrawerItem(row as T);
                    }
                    explicitOnRowClick?.(row as T);
                    customTableOnRowClick?.(row);
                  }
                : undefined;

              const resolvedGetRowHref =
                props.getRowHref ??
                config?.getRowHref ??
                (
                  customTableProps as
                    | { getRowHref?: (item: any) => string | null | undefined }
                    | undefined
                )?.getRowHref;

              const resolvedSelectedRowId = isOperationalSplit
                ? desktopInspectorItem
                  ? String(desktopInspectorItem.id ?? "")
                  : null
                : (customTableProps?.selectedRowId ??
                  (activeDetailDrawerItem
                    ? String((activeDetailDrawerItem as any)?.id ?? "")
                    : undefined));

              const tableElement = (
                <TanStackCrudTable
                  data={viewModel.items}
                  columns={tableColumns}
                  resource={config?.resource}
                  actions={
                    recordExperienceConfig
                      ? [
                          ...(actions ?? []).filter(
                            (action) => !isPresentationModeMenuAction(action),
                          ),
                          ...((actions ?? []).some(
                            (action) => action.label === "View details" || action.isView,
                          )
                            ? []
                            : [
                                {
                                  label: t("recordExperience.actions.viewDetails", {
                                    defaultValue: "View details",
                                  }),
                                  onClick: (row: T) => openRecordForView(row),
                                  show: () => true,
                                },
                              ]),
                        ]
                      : actions
                  }
                  loading={isInitialLoading}
                  refreshing={isBackgroundRefreshing}
                  embeddedInLoadingRegion
                  selectable={config?.enableBulkActions === true}
                  selectedItems={viewModel.selectedItems}
                  onSelectionChange={
                    config?.enableBulkActions === true ? viewModel.setSelectedItems : undefined
                  }
                  pagination={
                    pagination &&
                    Number.isFinite(pagination.page) &&
                    Number.isFinite(pagination.pageSize)
                      ? {
                          ...pagination,
                          currentPage: pagination.page,
                        }
                      : undefined
                  }
                  onSearch={search?.onChange}
                  searchValue={search?.value}
                  searchInputRef={search?.inputRef ?? activeSearchInputRef}
                  searchPlaceholder={search?.placeholder}
                  searchDebounceMs={config?.searchConfig?.debounceMs}
                  emptyMessage={
                    emptyState || <EmptyState bare icon={Inbox} title={t("common.noData")} />
                  }
                  stickyActions={config?.stickyActions}
                  renderActions={
                    config?.renderActions ? (row) => config.renderActions?.(row as T) : undefined
                  }
                  renderMobileCard={
                    config?.renderMobileCard
                      ? (row, rowActions) =>
                          config.renderMobileCard?.(
                            row as T,
                            rowActions as CrudAction<T>[] | undefined,
                          )
                      : undefined
                  }
                  {...(integratedTableProps as Partial<TanStackCrudTableProps<any>>)}
                  {...(customTableProps || {})}
                  tableId={customTableProps?.tableId ?? resolvedTableId}
                  getRowHref={
                    resolvedGetRowHref ? (row) => resolvedGetRowHref(row as T) : undefined
                  }
                  getItemDisplayName={
                    (customTableProps?.getItemDisplayName ?? config?.getItemDisplayName) as
                      | ((item: any) => string)
                      | undefined
                  }
                  selectedRowId={resolvedSelectedRowId}
                  onRowClick={mergedOnRowClick}
                  sortColumn={resolvedSortColumn}
                  sortDirection={resolvedSortDirection}
                  onSortChange={resolvedOnSortChange}
                />
              );

              if (!isOperationalSplit || (currentItems.length === 0 && !viewModel.loading)) {
                return tableElement;
              }

              return (
                <>
                  <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12">
                    <div className="min-w-0 lg:col-span-8">{tableElement}</div>
                    <aside className="hidden min-w-0 lg:sticky lg:top-4 lg:col-span-4 lg:block">
                      <Card className="flex max-h-[calc(100dvh-8rem)] flex-col overflow-hidden border-nx-line bg-nx-surface">
                        <div className="custom-scrollbar flex-1 overflow-y-auto p-4">
                          {desktopInspectorItem ? (
                            renderOperationalInspectorBody(desktopInspectorItem, true)
                          ) : viewModel.loading ? (
                            <div
                              className="space-y-3"
                              aria-busy="true"
                              aria-label={t("common.loading", { defaultValue: "Loading" })}
                            >
                              <Skeleton className="h-5 w-2/3" />
                              <Skeleton className="h-14 w-full rounded-nx-md" />
                              <Skeleton className="h-14 w-full rounded-nx-md" />
                            </div>
                          ) : (
                            <EmptyState
                              bare
                              icon={Inbox}
                              title={t("crud.split.selectRecord", {
                                defaultValue: "Select a record to inspect",
                              })}
                            />
                          )}
                        </div>
                      </Card>
                    </aside>
                  </div>

                  {isBelowLg && explicitSelectedSplitItem && (
                    <DetailSheet
                      open={true}
                      onOpenChange={(open) => {
                        if (!open) handleClearOperationalSelection();
                      }}
                      title={resolveSplitItemTitle(explicitSelectedSplitItem)}
                      width={config?.splitInspectorWidth ?? "lg"}
                      side="end"
                    >
                      {config?.renderSplitDetail ? (
                        <DetailSheetBody className="p-5 pt-12 sm:p-6">
                          {renderOperationalInspectorBody(explicitSelectedSplitItem, true)}
                        </DetailSheetBody>
                      ) : (
                        <>
                          <DetailSheetHeader className="flex items-center justify-between gap-2">
                            <h3 className="text-base font-semibold text-nx-ink truncate">
                              {resolveSplitItemTitle(explicitSelectedSplitItem)}
                            </h3>
                            {renderRowActionButtons(explicitSelectedSplitItem)}
                          </DetailSheetHeader>
                          <DetailSheetBody className="p-5 sm:p-6">
                            {renderOperationalInspectorBody(explicitSelectedSplitItem, false)}
                          </DetailSheetBody>
                        </>
                      )}
                    </DetailSheet>
                  )}
                </>
              );
            })()
          );

        const wrappedActiveViewBody = recordExperienceConfig
          ? (() => {
              const effectiveHostRenderer = props.renderDetailDrawer ?? config?.renderDetailDrawer;
              const hostEditAction = actions?.find((a) => a.isEdit);
              const canEditFromHost = Boolean(
                hostEditAction ||
                (effectivePermissions.canUpdate &&
                  typeof viewModel?.updateItem === "function" &&
                  (config?.editFields || propEditFields || createFields)),
              );
              const makeHandleHostEdit = (record: T) =>
                canEditFromHost
                  ? () => {
                      if (hostEditAction?.onClick) {
                        closeDetailDrawer();
                        void hostEditAction.onClick(record);
                      } else {
                        setRecordHostIntent("edit");
                      }
                    }
                  : undefined;
              const handleHostNavigateFullPage =
                recordExperienceConfig.onNavigateFullPage || recordExperienceRowHref
                  ? (record: T, href: string | null) => {
                      if (recordExperienceConfig.onNavigateFullPage) {
                        closeDetailDrawerImmediate();
                        recordExperienceConfig.onNavigateFullPage(record, href);
                        return;
                      }
                      const target = href || recordExperienceRowHref?.(record);
                      if (target) {
                        closeDetailDrawerImmediate();
                        if (typeof optionalRouter?.push === "function") {
                          optionalRouter.push(target);
                        } else if (
                          typeof window !== "undefined" &&
                          target.startsWith("/") &&
                          !target.startsWith("//")
                        ) {
                          window.location.assign(target);
                        }
                      }
                    }
                  : undefined;

              return (
                <RecordExperienceHost<T>
                  collection={activeViewBody}
                  activeRecord={activeDetailDrawerItem}
                  activeRecordId={
                    activeDetailDrawerItem
                      ? String((activeDetailDrawerItem as any)?.id ?? "")
                      : null
                  }
                  activeRecordTitle={
                    activeDetailDrawerItem
                      ? ((props.detailDrawerTitle ?? config?.detailDrawerTitle)?.(
                          activeDetailDrawerItem,
                        ) ??
                        config?.getItemDisplayName?.(activeDetailDrawerItem) ??
                        String(
                          (activeDetailDrawerItem as any)?.name ??
                            (activeDetailDrawerItem as any)?.title ??
                            (activeDetailDrawerItem as any)?.id ??
                            title,
                        ))
                      : title
                  }
                  intent={recordHostIntent}
                  capability={resolvedRecordCapability}
                  preferences={syncedRecordPrefs.preferences}
                  containerWidthOverride={recordExperienceConfig.containerWidthOverride}
                  onRequestClose={closeDetailDrawer}
                  onNavigateFullPage={handleHostNavigateFullPage}
                  returnFocusRef={lastActivatedTriggerRef}
                  renderRecordContent={({ record, intent }) => {
                    const handleHostEdit = makeHandleHostEdit(record);
                    if (intent === "view" && effectiveHostRenderer) {
                      return effectiveHostRenderer(record, {
                        close: closeDetailDrawer,
                        onEdit: handleHostEdit,
                      });
                    }
                    const hostOwnFields = resolveEditFields(record);
                    const hostCustomFields =
                      intent === "edit" ? editCustomFieldConfigs : viewCustomFieldConfigs;
                    const hostFields = [...hostOwnFields, ...hostCustomFields].filter(
                      (field) =>
                        !effectiveIsFieldRestricted(
                          decodeCustomFieldName(field.name) ?? field.name,
                        ) && !isFieldRestricted(decodeCustomFieldName(field.name) ?? field.name),
                    );
                    return (
                      <GenericForm
                        key={String((record as any)?.id ?? "host-edit")}
                        fields={hostFields}
                        onDirtyChange={intent === "edit" ? setHostEditDirty : undefined}
                        submitDisabled={Boolean(
                          intent === "edit" &&
                          config?.entityTypeKey &&
                          (!customFieldsForEdit.isReady || customFieldsForEdit.error),
                        )}
                        initialValues={
                          config?.editInitialValues
                            ? config.editInitialValues(record)
                            : (record as Record<string, any>)
                        }
                        onSubmit={async (data) => {
                          if (intent !== "edit") return;
                          const recordId = (record as any)?.id;
                          if (!recordId || typeof viewModel?.updateItem !== "function") return;
                          if (
                            config?.entityTypeKey &&
                            (!customFieldsForEdit.isReady || customFieldsForEdit.error)
                          ) {
                            return;
                          }
                          const { entityData, customFieldValues } = splitCustomFieldValues(data);
                          for (const key of Object.keys(entityData)) {
                            if (
                              effectiveIsFieldRestricted(key) ||
                              isFieldRestricted(key) ||
                              entityData[key] === "***"
                            ) {
                              delete entityData[key];
                            }
                          }
                          for (const cfKey of Object.keys(customFieldValues)) {
                            if (
                              effectiveIsFieldRestricted(cfKey) ||
                              isFieldRestricted(cfKey) ||
                              customFieldValues[cfKey] === "***"
                            ) {
                              delete customFieldValues[cfKey];
                            }
                          }
                          await viewModel.updateItem(recordId, entityData);
                          if (config?.entityTypeKey && Object.keys(customFieldValues).length > 0) {
                            await getCustomFieldsExtensionOrThrow().saveValues(
                              config.entityTypeKey,
                              recordId,
                              customFieldValues,
                            );
                            void customFieldsForEdit.refetch();
                          }
                          if (viewModel.confirmUpdateSuccess) {
                            viewModel.confirmUpdateSuccess();
                          }
                          closeDetailDrawerImmediate();
                        }}
                        onCancel={closeDetailDrawer}
                        readOnly={intent === "view"}
                      />
                    );
                  }}
                  renderRecordFooter={({ record, intent }) => {
                    if (intent !== "view" || !effectiveHostRenderer) return null;
                    const visibleFooterActions = (actions ?? []).filter(
                      (action) => !action.isEdit && (!action.show || action.show(record)),
                    );
                    const handleHostEdit = makeHandleHostEdit(record);
                    if (visibleFooterActions.length === 0 && !handleHostEdit) return null;
                    return (
                      <div className="flex w-full items-center justify-between gap-3">
                        {visibleFooterActions.length > 0 && (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                data-testid="crud-detail-drawer-more"
                                className="h-10 gap-2 border-nx-line-hi bg-nx-surface px-4 text-sm font-medium text-nx-ink hover:bg-nx-hover"
                              >
                                <MoreHorizontal
                                  className="size-4 text-nx-ink-2"
                                  aria-hidden="true"
                                />
                                <span>{t("common.more", { defaultValue: "More" })}</span>
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="start" className="min-w-[180px]">
                              {visibleFooterActions.map((action, index) => (
                                <DropdownMenuItem
                                  key={`${action.label}-${index}`}
                                  disabled={action.loading || action.disabled?.(record)}
                                  title={action.tooltip}
                                  onClick={() => void action.onClick?.(record)}
                                  className={cn(
                                    "gap-2 text-xs",
                                    action.variant === "destructive" &&
                                      "text-nx-danger focus:text-nx-danger",
                                    action.className,
                                  )}
                                >
                                  {action.icon && (
                                    <span className="shrink-0" aria-hidden="true">
                                      {action.icon}
                                    </span>
                                  )}
                                  <span>{action.label}</span>
                                </DropdownMenuItem>
                              ))}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        )}

                        {handleHostEdit && (
                          <Button
                            type="button"
                            variant="default"
                            size="sm"
                            data-testid="crud-detail-drawer-edit"
                            onClick={handleHostEdit}
                            className="ms-auto h-10 gap-2 px-5 text-sm font-semibold"
                          >
                            <Pencil className="size-4" aria-hidden="true" />
                            <span>
                              {hostEditAction?.label || t("common.edit", { defaultValue: "Edit" })}
                            </span>
                          </Button>
                        )}
                      </div>
                    );
                  }}
                />
              );
            })()
          : activeViewBody;

        if (isBackgroundRefreshing) {
          return (
            <QueryUiStateFrame
              state="background-refresh"
              skeleton={null}
              refreshingLabel={t("common.refreshing", { defaultValue: "Refreshing..." })}
            >
              {wrappedActiveViewBody}
            </QueryUiStateFrame>
          );
        }

        return wrappedActiveViewBody;
      })()}

      {/* Custom footer content */}
      {config?.customFooterContent && <div className="mt-6">{config.customFooterContent}</div>}

      {/* Unified Modal for Create */}
      <GenericModal
        open={viewModel.isCreateModalOpen}
        onOpenChange={viewModel.setIsCreateModalOpen}
        title={t("crud.modal.createTitle", { entity })}
        description={t("crud.modal.createDescription", { entity })}
        surface={config?.formSurface}
        // Screen's own fields only — see the editFormKey note above: keying on
        // the custom-field configs remounted the form (wiping it) every time
        // the inline "+ Add custom field" dialog added one.
        formKey={`create-form-${JSON.stringify(createFields?.map((f) => f.name).sort())}-${
          config?.formKey || 0
        }`}
      >
        {config?.formSurface === "Wizard" && (
          <div className="mb-4 flex items-center gap-2 rounded-nx-md border border-nx-line bg-nx-hover px-3 py-2 text-xs text-nx-ink-2">
            <span className="font-semibold text-nx-accent">
              {t("crud.wizard.stepByStep", { defaultValue: "Step-by-Step Wizard" })}
            </span>
            <span aria-hidden="true">•</span>
            <span>
              {t("crud.wizard.createInstruction", {
                entity,
                defaultValue: `Complete all required sections below to create ${entity}`,
              })}
            </span>
          </div>
        )}
        {(() => {
          const hasCreateDiscoveryPending = Boolean(
            config?.entityTypeKey &&
            viewModel.isCreateModalOpen &&
            !customFieldsForCreate.hasSettled &&
            !customFieldsForCreate.error,
          );
          const createDiscoveryError = config?.entityTypeKey ? customFieldsForCreate.error : null;
          if (hasCreateDiscoveryPending) {
            return (
              <div className="space-y-4 py-2">
                <LoadingRegion loading={true} label={t("common.loading")}>
                  <FormSkeleton fields={4} showActions={false} />
                </LoadingRegion>
                <div className="flex justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => viewModel.setIsCreateModalOpen(false)}
                  >
                    {t("common.cancel")}
                  </Button>
                </div>
              </div>
            );
          }
          if (createDiscoveryError && !customFieldsForCreate.hasSettled) {
            return (
              <div className="space-y-4">
                <ErrorMessage
                  message={createDiscoveryError.message}
                  size="sm"
                  onRetry={() => void customFieldsForCreate.refetch()}
                />
                <div className="flex justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => viewModel.setIsCreateModalOpen(false)}
                  >
                    {t("common.cancel")}
                  </Button>
                </div>
              </div>
            );
          }
          return (
            <>
              {createDiscoveryError && (
                <div className="mb-4">
                  <ErrorMessage
                    message={createDiscoveryError.message}
                    size="sm"
                    onRetry={() => void customFieldsForCreate.refetch()}
                  />
                </div>
              )}
              <GenericForm
                fields={createFieldsWithCustom || []}
                initialValues={config?.createInitialValues || {}}
                submitDisabled={Boolean(
                  config?.entityTypeKey &&
                  (!customFieldsForCreate.isReady || customFieldsForCreate.error),
                )}
                onSubmit={async (data) => {
                  if (
                    config?.entityTypeKey &&
                    (!customFieldsForCreate.isReady || customFieldsForCreate.error)
                  ) {
                    return;
                  }
                  const { entityData, customFieldValues } = splitCustomFieldValues(data);
                  // Sanitize: never submit restricted fields or masked sentinel placeholders to the server
                  for (const key of Object.keys(entityData)) {
                    if (isFieldRestricted(key) || entityData[key] === "***") {
                      delete entityData[key];
                    }
                  }
                  for (const cfKey of Object.keys(customFieldValues)) {
                    if (isFieldRestricted(cfKey) || customFieldValues[cfKey] === "***") {
                      delete customFieldValues[cfKey];
                    }
                  }
                  const shouldSaveCustomFields = !entityData.deferCustomFieldsToSetup;
                  delete entityData.deferCustomFieldsToSetup;
                  const created = await viewModel.createItem(entityData);
                  const newId = (created as { id?: string } | undefined)?.id;
                  if (config?.entityTypeKey && shouldSaveCustomFields) {
                    if (Object.keys(customFieldValues).length > 0) {
                      if (!newId) {
                        // The values were typed, the record was created, and there is
                        // no id to hang them on — dropping them silently is the one
                        // outcome the user can't detect. Throwing routes this into
                        // GenericForm's catch → setServerError, which renders it.
                        // Deliberately NOT calling setIsCreateModalOpen(false) below
                        // this point: the dialog must stay mounted for that error to
                        // be visible.
                        throw new Error(
                          "Custom field values could not be saved: this screen's create response did not return an id. entityTypeKey requires createItem to resolve to { id }.",
                        );
                      }
                      // Let a save failure here propagate too — same reasoning as
                      // above, same catch → setServerError path, same "don't close"
                      // requirement.
                      await getCustomFieldsExtensionOrThrow().saveValues(
                        config.entityTypeKey,
                        newId,
                        customFieldValues,
                      );
                      void customFieldsForCreate.refetch();
                    }
                  }
                  // Reaching this line means the entity creation and any custom-field
                  // save (if there was one to do and not deferred) have settled
                  // successfully — fire the success toast and close the modal.
                  // If the viewmodel opted into deferSuccessEffects (e.g. for custom fields),
                  // confirmCreateSuccess triggers the deferred toast and closes the modal.
                  // Otherwise, fall back to closing the modal directly if confirmCreateSuccess is not defined.
                  if (viewModel.confirmCreateSuccess) {
                    viewModel.confirmCreateSuccess();
                  } else {
                    viewModel.setIsCreateModalOpen(false);
                  }
                }}
                onCancel={() => viewModel.setIsCreateModalOpen(false)}
              />
            </>
          );
        })()}
        {config?.entityTypeKey && (
          <CustomFieldsExtensionTrigger
            entityTypeKey={config.entityTypeKey}
            entityDisplayName={title}
            // InlineAddTrigger's onCreated is `() => void`, so handing it
            // `refetch` directly floated the returned promise. refetch never
            // rejects (useCustomFieldsFormFields captures failures into its own
            // `error` state), and the explicit `void` keeps that intentional.
            onCreated={() => {
              void customFieldsForCreate.refetch();
            }}
          />
        )}
      </GenericModal>

      {/* Unified Modal for Edit */}
      <GenericModal
        open={viewModel.isEditModalOpen}
        onOpenChange={(open) => {
          if (!open) {
            viewModel.closeEditModal();
          }
        }}
        title={t("crud.modal.editTitle", { entity })}
        description={t("crud.modal.editDescription", { entity })}
        surface={config?.formSurface}
        // Frozen while the modal is closing. `closeEditModal` nulls
        // `editingItem` and flips `isEditModalOpen` in the same batch, so the
        // key used to flip to "…-new-…" during the exit animation and remount
        // the form to an empty state — the user watched their data blank out on
        // the way out.
        formKey={editFormKey}
      >
        {config?.formSurface === "Wizard" && (
          <div className="mb-4 flex items-center gap-2 rounded-nx-md border border-nx-line bg-nx-hover px-3 py-2 text-xs text-nx-ink-2">
            <span className="font-semibold text-nx-accent">
              {t("crud.wizard.stepByStep", { defaultValue: "Step-by-Step Wizard" })}
            </span>
            <span aria-hidden="true">•</span>
            <span>
              {t("crud.wizard.editInstruction", {
                entity,
                defaultValue: `Review and update ${entity} sections below`,
              })}
            </span>
          </div>
        )}
        {(() => {
          const hasEditCustomFieldsGate = Boolean(
            config?.entityTypeKey && viewModel.isEditModalOpen && viewModel.editingItem?.id,
          );
          const hasEditDiscoveryPending = Boolean(
            hasEditCustomFieldsGate &&
            !customFieldsForEdit.hasSettled &&
            !customFieldsForEdit.error,
          );
          const editDiscoveryError = hasEditCustomFieldsGate ? customFieldsForEdit.error : null;
          if (hasEditDiscoveryPending) {
            return (
              <div className="space-y-4 py-2">
                <LoadingRegion loading={true} label={t("common.loading")}>
                  <FormSkeleton fields={4} showActions={false} />
                </LoadingRegion>
                <div className="flex justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => viewModel.closeEditModal()}
                  >
                    {t("common.cancel")}
                  </Button>
                </div>
              </div>
            );
          }
          if (editDiscoveryError && !customFieldsForEdit.hasSettled) {
            return (
              <div className="space-y-4">
                <ErrorMessage
                  message={editDiscoveryError.message}
                  size="sm"
                  onRetry={() => void customFieldsForEdit.refetch()}
                />
                <div className="flex justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => viewModel.closeEditModal()}
                  >
                    {t("common.cancel")}
                  </Button>
                </div>
              </div>
            );
          }
          return (
            <>
              {editDiscoveryError && (
                <div className="mb-4">
                  <ErrorMessage
                    message={editDiscoveryError.message}
                    size="sm"
                    onRetry={() => void customFieldsForEdit.refetch()}
                  />
                </div>
              )}
              <GenericForm
                fields={editFieldsWithCustom}
                submitDisabled={Boolean(
                  hasEditCustomFieldsGate &&
                  (!customFieldsForEdit.isReady || customFieldsForEdit.error),
                )}
                onSubmit={async (data) => {
                  if (!viewModel.editingItem) return;
                  if (
                    hasEditCustomFieldsGate &&
                    (!customFieldsForEdit.isReady || customFieldsForEdit.error)
                  ) {
                    return;
                  }
                  const { entityData, customFieldValues } = splitCustomFieldValues(data);
                  // Sanitize: never submit restricted fields or masked sentinel placeholders to the server
                  for (const key of Object.keys(entityData)) {
                    if (isFieldRestricted(key) || entityData[key] === "***") {
                      delete entityData[key];
                    }
                  }
                  for (const cfKey of Object.keys(customFieldValues)) {
                    if (isFieldRestricted(cfKey) || customFieldValues[cfKey] === "***") {
                      delete customFieldValues[cfKey];
                    }
                  }
                  await viewModel.updateItem(viewModel.editingItem.id, entityData);
                  if (config?.entityTypeKey) {
                    if (Object.keys(customFieldValues).length > 0) {
                      // Let a save failure here propagate — GenericForm's catch →
                      // setServerError renders it, and (with the screen's
                      // useXViewModel opted into deferSuccessEffects) the dialog
                      // stays open and un-auto-closed to show it, same reasoning
                      // as the create path above.
                      await getCustomFieldsExtensionOrThrow().saveValues(
                        config.entityTypeKey,
                        viewModel.editingItem.id,
                        customFieldValues,
                      );
                      void customFieldsForEdit.refetch();
                    }
                  }
                  // Same sequencing as the create path: fire the toast and close
                  // only after the entity update and custom-field save (if any) have settled.
                  if (viewModel.confirmUpdateSuccess) {
                    viewModel.confirmUpdateSuccess();
                  } else {
                    viewModel.closeEditModal();
                  }
                }}
                initialValues={
                  config?.editInitialValues && viewModel.editingItem
                    ? config.editInitialValues(viewModel.editingItem)
                    : viewModel.editingItem || {}
                }
                onCancel={() => viewModel.closeEditModal()}
              />
            </>
          );
        })()}
        {config?.entityTypeKey && (
          <CustomFieldsExtensionTrigger
            entityTypeKey={config.entityTypeKey}
            entityDisplayName={title}
            // Same fire-and-forget contract as the create modal's trigger.
            onCreated={() => {
              void customFieldsForEdit.refetch();
            }}
          />
        )}
      </GenericModal>

      {/* View Modal */}
      <Dialog
        open={viewModel.viewModalOpen}
        onOpenChange={(open) => {
          if (!open) {
            viewModel.closeViewModal();
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("crud.modal.viewTitle", { entity: title })}</DialogTitle>
            <DialogDescription className="sr-only">
              {t("crud.modal.viewDescription", {
                entity: title,
                defaultValue: `View ${title} details`,
              })}
            </DialogDescription>
          </DialogHeader>
          {(() => {
            const hasViewCustomFieldsGate = Boolean(
              config?.entityTypeKey && viewModel.viewModalOpen && viewModel.viewItem?.id,
            );
            const hasViewDiscoveryPending = Boolean(
              hasViewCustomFieldsGate &&
              !customFieldsForView.hasSettled &&
              !customFieldsForView.error,
            );
            const viewDiscoveryError = hasViewCustomFieldsGate ? customFieldsForView.error : null;

            return (
              <div className="space-y-4">
                {hasViewDiscoveryPending && (
                  <LoadingRegion loading={true} label={t("common.loading")}>
                    <FormSkeleton fields={2} showActions={false} />
                  </LoadingRegion>
                )}
                {viewDiscoveryError && !customFieldsForView.hasSettled && (
                  <ErrorMessage
                    message={viewDiscoveryError.message}
                    size="sm"
                    onRetry={() => void customFieldsForView.refetch()}
                  />
                )}
                <GenericForm
                  fields={viewFieldsWithCustom || createFieldsWithCustom || []}
                  initialValues={
                    config?.editInitialValues && viewModel.viewItem
                      ? config.editInitialValues(viewModel.viewItem)
                      : viewModel.viewItem || {}
                  }
                  onSubmit={async () => {}} // No-op for read-only
                  onCancel={viewModel.closeViewModal}
                  readOnly={true}
                />
              </div>
            );
          })()}
        </DialogContent>
      </Dialog>

      {/* Right-Side Detail Inspector Drawer (desktop sm:max-w-lg / full-height < md) */}
      {(() => {
        if (recordExperienceConfig) return null;
        const effectiveRenderDetailDrawer = props.renderDetailDrawer ?? config?.renderDetailDrawer;
        if (!effectiveRenderDetailDrawer) return null;
        const effectiveDetailDrawerTitle = props.detailDrawerTitle ?? config?.detailDrawerTitle;
        const drawerItem = activeDetailDrawerItem;
        const drawerTitle = drawerItem
          ? (effectiveDetailDrawerTitle?.(drawerItem) ??
            config?.getItemDisplayName?.(drawerItem) ??
            String(
              (drawerItem as any)?.name ??
                (drawerItem as any)?.title ??
                (drawerItem as any)?.id ??
                title,
            ))
          : title;
        const drawerSubtitle =
          drawerItem && config?.detailDrawerSubtitle
            ? config.detailDrawerSubtitle(drawerItem)
            : undefined;
        const editAction = actions?.find((a) => a.isEdit);
        const canEditFromDrawer = Boolean(
          editAction ||
          (effectivePermissions.canUpdate &&
            typeof viewModel?.openEditModal === "function" &&
            (config?.editFields || propEditFields || createFields)),
        );
        const handleDrawerEdit =
          drawerItem && canEditFromDrawer
            ? () => {
                closeDetailDrawer();
                if (editAction?.onClick) {
                  void editAction.onClick(drawerItem);
                } else {
                  viewModel.openEditModal?.(drawerItem);
                }
              }
            : undefined;
        const drawerActions = actions?.filter((a) => !a.isEdit);

        return (
          <CrudDetailDrawer<T>
            open={Boolean(drawerItem)}
            onOpenChange={(nextOpen) => {
              if (!nextOpen) {
                closeDetailDrawer();
              }
            }}
            item={drawerItem}
            title={drawerTitle}
            subtitle={drawerSubtitle}
            actions={drawerActions}
            onEdit={handleDrawerEdit}
          >
            {drawerItem
              ? effectiveRenderDetailDrawer(drawerItem, {
                  close: closeDetailDrawer,
                  onEdit: handleDrawerEdit,
                })
              : null}
          </CrudDetailDrawer>
        );
      })()}

      {/* Scoped Table Preferences: Record display sheet (`SCRIPE-821` / `Amendment A`) */}
      {recordExperienceConfig && (
        <RecordDisplayPreferencesPanel
          scope="registry"
          asSheet
          open={recordPrefsOpen}
          onOpenChange={setRecordPrefsOpen}
          registryLabel={recordExperienceConfig.registryLabel ?? title}
          capability={resolvedRecordCapability}
          globalPreferences={syncedRecordPrefs.preferences.global}
          registryOverride={syncedRecordPrefs.registryOverride}
          onApplyRegistry={syncedRecordPrefs.applyRegistryOverride}
          onResetOverride={syncedRecordPrefs.resetOverride}
          isImpersonating={syncedRecordPrefs.isImpersonating}
        />
      )}

      {/* Unsaved-changes guard for RecordExperienceHost inline edit mode (`SCRIPE-1112`) */}
      {recordExperienceConfig && (
        <ConfirmationDialog
          open={Boolean(pendingHostLeave)}
          onOpenChange={(nextOpen) => {
            if (!nextOpen) {
              setPendingHostLeave(null);
            }
          }}
          variant="warning"
          title={t("recordExperience.form.unsavedTitle")}
          description={t("recordExperience.form.unsavedDescription")}
          confirmText={t("recordExperience.form.discardChanges")}
          cancelText={t("recordExperience.form.keepEditing")}
          onConfirm={() => {
            const pending = pendingHostLeave;
            setPendingHostLeave(null);
            setHostEditDirty(false);
            if (!pending) return;
            if (pending.kind === "close") {
              closeDetailDrawerImmediate();
            } else {
              setRecordHostIntent("view");
              setDetailDrawerItem(pending.row);
            }
          }}
          onCancel={() => setPendingHostLeave(null)}
        />
      )}

      {/* Professional confirmation dialog for delete and confirmed action operations */}
      <ConfirmationDialog
        open={actionConfirmation.isOpen}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            actionConfirmation.cancel();
          }
        }}
        title={actionConfirmation.options.title || t("common.confirmAction")}
        description={actionConfirmation.options.description || t("common.deleteWarning")}
        confirmText={
          actionConfirmation.options.confirmButtonText ||
          (actionConfirmation.options.variant === "destructive"
            ? t("common.delete")
            : t("common.confirm"))
        }
        cancelText={t("common.cancel")}
        onConfirm={actionConfirmation.execute}
        onCancel={actionConfirmation.cancel}
        variant={actionConfirmation.options.variant || "default"}
        isLoading={actionConfirmation.isPending}
        preventAutoClose={true}
      />
    </div>
  );
}

// P1.4: Memoize to prevent re-renders when parent state changes
export const GenericCrudView = memo(GenericCrudViewInner) as typeof GenericCrudViewInner;

function getCustomFieldsExtensionOrThrow() {
  const api = getCustomFieldsExtension();
  if (!api) {
    throw new Error(
      "entityTypeKey was set on a CrudConfig but the CustomFields extension is not registered — check that src/shell/workspace-bootstrap.ts imports the CustomFields bootstrap module.",
    );
  }
  return api;
}

function useIsBelowLg(): boolean {
  const [isBelowLg, setIsBelowLg] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }
    const mql = window.matchMedia("(max-width: 1023px)");
    const sync = () => setIsBelowLg(mql.matches);
    sync();
    if (typeof mql.addEventListener === "function") {
      mql.addEventListener("change", sync);
      return () => mql.removeEventListener("change", sync);
    }
    mql.addListener?.(sync);
    return () => mql.removeListener?.(sync);
  }, []);

  return isBelowLg;
}

function isStatGridProps(value: unknown): value is StatGridProps {
  return (
    typeof value === "object" &&
    value !== null &&
    !isValidElement(value) &&
    Array.isArray((value as StatGridProps).items)
  );
}

function isStatGridItemsArray(value: unknown): value is StatGridItem[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item) => typeof item === "object" && item !== null && "label" in item && "value" in item,
    )
  );
}

const COMPACT_KPI_COLS: Record<number, string> = {
  1: "grid-cols-1",
  2: "grid-cols-2",
  3: "grid-cols-2 sm:grid-cols-3",
  4: "grid-cols-2 lg:grid-cols-4",
  5: "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5",
  6: "grid-cols-2 sm:grid-cols-3 lg:grid-cols-6",
};

export interface KpiCompactStripProps {
  items: StatGridItem[];
  loading?: boolean;
  collapsible?: boolean;
  defaultCollapsed?: boolean;
  /** Controlled collapsed state (used when `Summary v` toggle lives on the underline tab bar). */
  collapsed?: boolean;
  /** Suppresses the standalone collapsed bar when an external host renders the `Summary v` toggle. */
  hideCollapsedPlaceholder?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  className?: string;
}

/**
 * KpiCompactStrip — the ultra-slim horizontal Summary strip (`14-summary.png`).
 *
 * Desktop (`>= md`): single horizontal row with inline `label  value` pairs,
 * vertical hairline dividers, and a subtle trailing collapse chevron.
 * Mobile (`< md`): crisp 2-column grid of stacked metric pairs (`mobile-390/14-summary.png`).
 */
export function KpiCompactStrip({
  items,
  loading = false,
  collapsible = false,
  defaultCollapsed = false,
  collapsed: controlledCollapsed,
  hideCollapsedPlaceholder = false,
  onCollapsedChange,
  className,
}: KpiCompactStripProps) {
  const { t, direction } = useCrudI18n();
  const [internalCollapsed, setInternalCollapsed] = useState<boolean>(Boolean(defaultCollapsed));
  const [mobileExpanded, setMobileExpanded] = useState<boolean>(false);

  if (!items || items.length === 0) return null;

  const isControlled = controlledCollapsed !== undefined;
  const isCollapsed = isControlled ? controlledCollapsed : internalCollapsed;

  const ariaLabel = t("crud.kpi.ariaLabel", { defaultValue: "Key figures" });
  const handleToggleCollapse = () => {
    const next = !isCollapsed;
    if (!isControlled) {
      setInternalCollapsed(next);
    }
    onCollapsedChange?.(next);
  };

  if (collapsible && isCollapsed) {
    if (hideCollapsedPlaceholder) {
      return null;
    }
    return (
      <div
        dir={direction}
        data-testid="kpi-compact-strip"
        data-collapsed="true"
        className={cn(
          "flex min-h-9 items-center justify-between gap-2 rounded-nx-md border border-nx-line bg-nx-surface px-3 py-1.5",
          className,
        )}
      >
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate text-xs font-medium text-nx-ink-2">{ariaLabel}</span>
          <Badge variant="neutral" className="rounded-full px-1.5 py-0 text-[11px] tabular-nums">
            {items.length}
          </Badge>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={handleToggleCollapse}
          aria-expanded={false}
          aria-label={t("crud.kpi.expand", { defaultValue: "Expand key figures" })}
          className="h-7 w-7 shrink-0 text-nx-ink-2 hover:text-nx-ink"
        >
          <ChevronDown className="size-4" aria-hidden="true" />
        </Button>
      </div>
    );
  }

  const gridColsClass =
    COMPACT_KPI_COLS[items.length] ?? "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4";

  const handleCollapseClick = () => {
    if (!isControlled && mobileExpanded) {
      setMobileExpanded(false);
      return;
    }
    handleToggleCollapse();
  };

  return (
    <div
      dir={direction}
      data-testid="kpi-compact-strip"
      data-collapsed="false"
      data-mobile-expanded={isControlled || mobileExpanded ? "true" : "false"}
      className={cn("overflow-hidden rounded-nx-md border border-nx-line bg-nx-surface", className)}
    >
      {!isControlled && !mobileExpanded && (
        <div
          data-testid="kpi-compact-mobile-summary"
          className="flex min-h-9 items-center justify-between gap-2 px-3 py-1.5 md:hidden"
        >
          <div className="flex min-w-0 items-center gap-2">
            <span className="truncate text-xs font-medium text-nx-ink-2">{ariaLabel}</span>
            <Badge variant="neutral" className="rounded-full px-1.5 py-0 text-[11px] tabular-nums">
              {items.length}
            </Badge>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setMobileExpanded(true)}
            aria-expanded={false}
            aria-label={t("crud.kpi.expand", { defaultValue: "Expand key figures" })}
            data-testid="kpi-compact-mobile-expand"
            className="h-7 w-7 shrink-0 text-nx-ink-2 hover:text-nx-ink"
          >
            <ChevronDown className="size-4" aria-hidden="true" />
          </Button>
        </div>
      )}

      <div
        className={cn(
          isControlled || mobileExpanded ? "flex items-stretch" : "hidden md:flex md:items-stretch",
        )}
      >
        <ul
          className={cn("-ms-px -mt-px grid min-w-0 flex-1 list-none p-0", gridColsClass)}
          aria-label={ariaLabel}
        >
          {items.map((item, index) => {
            const trendSign = item.trend ? (Math.sign(item.trend.value) < 0 ? "−" : "+") : "";
            const trendIsGood = item.trend
              ? item.invertTrend
                ? item.trend.value <= 0
                : item.trend.value >= 0
              : false;
            const Icon = item.icon;
            const iconNode = Icon ? (
              isValidElement(Icon) ? (
                <span className="shrink-0 text-nx-ink-3 [&>svg]:size-3.5" aria-hidden="true">
                  {Icon}
                </span>
              ) : (
                (() => {
                  const IconComp = Icon as LucideIcon;
                  return (
                    <IconComp className="size-3.5 shrink-0 text-nx-ink-3" aria-hidden="true" />
                  );
                })()
              )
            ) : null;

            const itemIsLoading = Boolean(loading || item.isLoading);
            const content = (
              <>
                {iconNode && <div className="shrink-0">{iconNode}</div>}
                <div className="flex min-w-0 flex-1 flex-col gap-0.5 md:flex-row md:items-center md:justify-between md:gap-2.5">
                  <span className="truncate text-xs font-medium text-nx-ink-3">{item.label}</span>
                  {itemIsLoading ? (
                    <Skeleton shape="title" className="h-4 w-14 shrink-0" />
                  ) : (
                    <span className="flex min-w-0 shrink-0 flex-wrap items-baseline gap-1.5">
                      <span className="min-w-0 max-w-full truncate text-base font-bold tabular-nums leading-tight text-nx-ink md:text-sm md:leading-none">
                        {item.value}
                      </span>
                      {item.suffix && (
                        <span className="text-xs font-medium text-nx-ink-3">{item.suffix}</span>
                      )}
                      {item.trend && (
                        <span
                          className={cn(
                            "text-xs font-medium tabular-nums",
                            Math.sign(item.trend.value) === 0
                              ? "text-nx-ink-3"
                              : trendIsGood
                                ? "text-success"
                                : "text-destructive",
                          )}
                        >
                          {trendSign}
                          {Math.abs(item.trend.value)}%
                        </span>
                      )}
                    </span>
                  )}
                </div>
              </>
            );

            return (
              <li
                key={item.id ?? `${item.label}-${index}`}
                className={cn(
                  "min-w-0 border-s border-t border-nx-line bg-nx-surface",
                  item.active && "bg-nx-accent-wash",
                )}
              >
                {item.onClick ? (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={item.onClick}
                    className="flex h-full w-full min-w-0 items-center justify-start gap-2 rounded-none px-3 py-2 text-start font-normal transition-colors duration-nx-micro ease-nx-enter hover:bg-nx-hover active:shadow-none focus-visible:outline-none focus-visible:shadow-nx-focus md:px-4 md:py-2"
                  >
                    {content}
                  </Button>
                ) : (
                  <div className="flex h-full min-w-0 items-center gap-2 px-3 py-2 md:px-4 md:py-2">
                    {content}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        {(collapsible || (!isControlled && mobileExpanded)) && (
          <div
            className={cn(
              "shrink-0 items-center border-s border-nx-line bg-nx-surface px-1.5",
              collapsible ? "flex" : "flex md:hidden",
            )}
          >
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={handleCollapseClick}
              aria-expanded={true}
              aria-label={t("crud.kpi.collapse", { defaultValue: "Collapse key figures" })}
              className="h-7 w-7 text-nx-ink-3 hover:text-nx-ink"
            >
              <ChevronUp className="size-4" aria-hidden="true" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

function CustomFieldsExtensionTrigger(props: {
  entityTypeKey: string;
  entityDisplayName?: string;
  onCreated: () => void;
}) {
  const api = getCustomFieldsExtension();
  if (!api) return null;
  const Trigger = api.InlineAddTrigger;
  return <Trigger {...props} />;
}
