import type { PaginationInfo } from "@core/common/pagination";
import type { DataExchangeFeatureConfig } from "@core/data-exchange";
import type { RecordExperienceCapability } from "@core/record-experience";
import type { FieldConfig } from "@core/ui/forms/generic-form";
import type { StatGridItem, StatGridProps } from "@core/ui/stat-card";
import type { CrudStatusTabItem, CrudStatusTabVariant } from "./components/crud-status-tabs";
import type {
  BulkAction,
  CrudAction,
  CrudColumn,
  CrudFormSurface,
  CrudLayoutPreset,
  CrudPermissions,
  CrudViewMode,
  CustomAction,
  KanbanColumnConfig,
} from "./crud-columns-actions";
import type { WorkflowKanbanConfig } from "./kanban/types";
import type { TanStackCrudTableProps } from "./table/types";
import type { CrudDetailDrawerHelpers, CrudSavedView } from "./types";
import type { CrudCalendarLayout } from "./views/CrudCalendarSection";

/** Opt-in config wiring `GenericCrudView` to `RecordExperienceHost` and scoped Table Preferences. */
export interface CrudRecordExperienceConfig<TItem = any> {
  /** Stable explicit registry key (`e.g. "crm.leads"`, `"identity.users"`). */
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

/** Configuration shared by all GenericCrudView presentation modes. */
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

export interface GenericCrudViewProps<T> {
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
