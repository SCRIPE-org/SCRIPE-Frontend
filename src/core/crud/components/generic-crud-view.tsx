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

import { Button } from "@core/ui/button";
import { sanitizeCsvCell } from "@core/common/sanitize";
import { Card } from "@core/ui/card";
import { Alert, AlertDescription } from "@core/ui/alert";
import { DetailSheet, DetailSheetHeader, DetailSheetBody } from "@core/ui/detail-sheet";
import { StatGrid, type StatGridItem, type StatGridProps } from "@core/ui/stat-card";
import {
  CrudStatusTabs,
  type CrudStatusTabItem,
  type CrudStatusTabTone,
} from "./crud-status-tabs";
import { GenericModal } from "./generic-modal";
import {
  DataExchangeToolbarActions,
  type DataExchangeFeatureConfig,
} from "@core/data-exchange";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@core/ui/dialog";
import { GenericForm, FieldConfig } from "@core/ui/forms/generic-form";
import { LoadingSpinner } from "@core/ui/loading-spinner";
import { Skeleton } from "@core/ui/skeleton";
import { ErrorMessage } from "@core/ui/error-message";
import { EmptyState } from "@core/ui/empty-state";
import { PageHeader } from "@core/ui/page-header";
import { ConfirmationDialog } from "@core/ui/confirmation-dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@core/ui/tooltip";
import { useConfirmedAction } from "@core/hooks/use-confirmed-action";
import { extractDeleteErrorMessage } from "@core/hooks/use-enhanced-delete";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { isSudoCancelledError } from "@core/store/useSudoStore";
import { useSettings } from "@core/providers/settings-provider";
import { cn } from "@core/common/utils";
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
  type TanStackCrudTableProps,
  type TanStackCrudTablePagination,
} from "../table";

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
  StatGridItem,
  StatGridProps,
  TanStackCrudTableProps,
  TanStackCrudTablePagination,
};
export {
  GenericWorkflowKanban,
  TanStackCrudTable,
  CrudStatusTabs,
  CrudCardGridSection,
  CrudSplitPaneSection,
  CrudCalendarSection,
};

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
  /** Optional counted status filter tabs rendered above the CRUD table */
  statusTabs?: CrudStatusTabItem[];
  /** Active key for `statusTabs` */
  activeStatusTab?: string;
  /** Callback when the user activates a tab in `statusTabs` */
  onStatusTabChange?: (key: string) => void;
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
  const { t } = useCrudI18n();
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
    [t]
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
              extractDeleteErrorMessage(error, undefined, itemType)
            );
          },
        }
      );
    },
    [actionConfirmation, viewModel, config, t, operationSuccess, operationError, toastInfo]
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
    [actionConfirmation, viewModel, t]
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
    [actionConfirmation, viewModel, t]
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
          }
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
    [actionConfirmation, viewModel, config, t]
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
    customFieldColumnOwnerIds
  );

  // Field-level security, keyed on the screen's OWN resource — the same resource
  // that guards the record itself, never Custom Fields' admin resource. Getting
  // that wrong is not a smaller filter, it is no filter: it was the exact defect
  // that let custom-field values bypass FLS on the server until Tier 1 fixed it.
  const isFieldRestricted = useIsFieldRestricted(config?.resource);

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
      ...allColumns.filter((col) => !isFieldRestricted(col.key)),
      ...customColumns.filter((col) => !isFieldRestricted(col.key)),
    ],
    [allColumns, isFieldRestricted, customColumns]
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
  const customFieldsForCreate = useCustomFieldsFormFields(config?.entityTypeKey, undefined);
  const customFieldsForEdit = useCustomFieldsFormFields(
    config?.entityTypeKey,
    viewModel.editingItem?.id
  );
  // The read-only View dialog is a separate open/item pair from Edit
  // (viewModel.viewItem, not viewModel.editingItem) — fetching custom-field
  // values off editingItem here left View always empty unless a record
  // happened to also be the current edit target.
  const customFieldsForView = useCustomFieldsFormFields(
    config?.entityTypeKey,
    viewModel.viewItem?.id
  );

  const rawCustomConfigs = customFieldsForCreate.fieldConfigs;
  const createFieldsWithCustom = useMemo(() => {
    const hasCustomFields = rawCustomConfigs.length > 0;
    const hasSendSetupEmail = Boolean(createFields?.some((f) => f.name === "sendSetupEmail"));
    const alreadyHasDeferSwitch = Boolean(
      createFields?.some((f) => f.name === "deferCustomFieldsToSetup")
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
      (field) => !isFieldRestricted(decodeCustomFieldName(field.name) ?? field.name)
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
    [config, propEditFields, propCreateFields, createFields]
  );
  const editingItem = viewModel.editingItem;
  const editFieldsOwn = useMemo(
    () => resolveEditFields(editingItem),
    [resolveEditFields, editingItem]
  );
  const editCustomFieldConfigs = customFieldsForEdit.fieldConfigs;
  const editFieldsWithCustom = useMemo(
    () =>
      [...editFieldsOwn, ...editCustomFieldConfigs].filter(
        (field) => !isFieldRestricted(decodeCustomFieldName(field.name) ?? field.name)
      ),
    [editFieldsOwn, editCustomFieldConfigs, isFieldRestricted]
  );
  // Same entity-owned field set as Edit (editFieldsOwn) — View has never had
  // its own field-shape resolution, only the custom-field portion needs the
  // view-item-keyed source.
  const viewCustomFieldConfigs = customFieldsForView.fieldConfigs;
  const viewFieldsWithCustom = useMemo(
    () =>
      [...editFieldsOwn, ...viewCustomFieldConfigs].filter(
        (field) => !isFieldRestricted(decodeCustomFieldName(field.name) ?? field.name)
      ),
    [editFieldsOwn, viewCustomFieldConfigs, isFieldRestricted]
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
          Number.isFinite(rawPagination.page) && rawPagination.page > 0
            ? rawPagination.page
            : 1;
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
    [hasPermission]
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

  // Keyboard shortcut listener for power users.
  //
  // This listener is global (window) and used to be unguarded, which made it a
  // dialog killer: Ctrl/Cmd+K pulled focus to the page-level search input while
  // a create/edit modal was open, and because GenericModal is `modal={false}`
  // (deliberately — see generic-modal.tsx) that focus move outside the panel
  // dismissed it mid-edit. Alt+N and Alt+R fired from inside open forms too.
  // Two guards now: never while the user is typing, never while any dialog is
  // open.
  useEffect(() => {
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
      // Covers dialogs this view does not own (module-specific modals,
      // confirmation dialogs, command palette) — Radix stamps both attributes.
      document.querySelector('[role="dialog"][data-state="open"]') !== null;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target) || anyDialogOpen()) return;

      // Focus search input: Cmd/Ctrl + K
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        search?.inputRef?.current?.focus();
        return;
      }
      // AltGr reports altKey AND ctrlKey; on Arabic and most European layouts
      // that combination is how real characters are typed, so it must not be
      // read as a shortcut.
      if (!e.altKey || e.ctrlKey) return;

      // Open add modal: Alt + N (only if allowed)
      if (e.key.toLowerCase() === "n" && showAddButton) {
        e.preventDefault();
        handleCreateClick();
      }
      // Refresh list: Alt + R
      if (e.key.toLowerCase() === "r") {
        e.preventDefault();
        viewModel.refresh();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [search, showAddButton, handleCreateClick, viewModel]);

  const [userSelectedViewMode, setUserSelectedViewMode] = useState<CrudViewMode | null>(null);
  const resolvedDefaultView: CrudViewMode =
    config?.defaultView && config.viewModes?.includes(config.defaultView)
      ? config.defaultView
      : (config?.viewModes?.[0] ?? "Table");
  const activeViewMode: CrudViewMode =
    userSelectedViewMode &&
    (!config?.viewModes || config.viewModes.includes(userSelectedViewMode))
      ? userSelectedViewMode
      : resolvedDefaultView;
  const setActiveViewMode = setUserSelectedViewMode;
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
    [hasControlledRowSelection, onRowSelect]
  );

  const handleClearOperationalSelection = useCallback(() => {
    if (!hasControlledRowSelection) {
      setSplitSelectedId(null);
    }
    onRowSelect?.(null);
  }, [hasControlledRowSelection, onRowSelect]);

  const handleCsvExport = useCallback(() => {
    const items: any[] = viewModel.items || [];
    const headerRow = columns.map((c) => sanitizeCsvCell(c.label)).join(",");
    const dataRows = items.map((row) =>
      columns.map((c) => sanitizeCsvCell(row?.[c.key])).join(",")
    );
    const csvContent = [headerRow, ...dataRows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${config?.resource || "records"}-export.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }, [viewModel.items, columns, config?.resource]);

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
                c.label.toLowerCase() === header.toLowerCase()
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
    [columns, viewModel, operationSuccess, operationError, t, parseCsvLine]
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
  const anyModalOpen =
    viewModel.isCreateModalOpen ||
    viewModel.isEditModalOpen ||
    viewModel.viewModalOpen ||
    isDataExchangeOpen;

  if (
    viewModel.loading &&
    viewModel.items.length === 0 &&
    !anyModalOpen &&
    !config?.toolbarContent &&
    !config?.kpiCards &&
    !config?.statusTabs &&
    config?.layoutPreset !== "operational-split"
  ) {
    return <LoadingSpinner showText={false} />;
  }

  if (viewModel.error && viewModel.items.length === 0 && !anyModalOpen) {
    return <ErrorMessage message={viewModel.error} onRetry={viewModel.refresh} />;
  }

  const availableViewModes: CrudViewMode[] =
    config?.viewModes && config.viewModes.length > 0 ? config.viewModes : ["Table"];
  const effectiveViewSwitchPosition =
    config?.viewSwitchPosition ?? (config?.hidePageHeader ? "toolbar" : "header");

  const renderViewSwitcher = (className?: string) => {
    if (availableViewModes.length <= 1) return null;
    return (
      <fieldset
        className={cn(
          "m-0 max-w-full min-w-0 inline-flex flex-wrap items-center rounded-nx-md border border-nx-line bg-nx-surface p-0.5",
          className
        )}
        aria-label={t("crud.views.switcherLabel", { defaultValue: "View mode switcher" })}
      >
        {availableViewModes.map((mode) => {
          const Icon =
            mode === "Kanban"
              ? Columns3
              : mode === "CardGrid"
                ? LayoutGrid
                : mode === "Calendar"
                  ? CalendarIcon
                  : mode === "SplitPane"
                    ? PanelLeft
                    : Table2;
          const active = activeViewMode === mode;
          return (
            <Button
              key={mode}
              type="button"
              variant={active ? "secondary" : "ghost"}
              size="sm"
              aria-pressed={active}
              onClick={() => setActiveViewMode(mode)}
              data-testid={`toggle-${mode.toLowerCase()}-view`}
              className={cn(
                "min-h-[36px] h-9 px-3 text-xs",
                active && "bg-nx-raised text-nx-ink font-semibold border border-nx-line-hi"
              )}
            >
              <Icon className="me-1.5 h-3.5 w-3.5" aria-hidden="true" />
              {getViewModeLabel(mode)}
            </Button>
          );
        })}
      </fieldset>
    );
  };

  const effectiveDataExchange =
    config?.dataExchange ??
    (config?.entityTypeKey ? { entityKey: config.entityTypeKey } : undefined);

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
    <div className="flex min-w-0 flex-col" style={{ gap: "calc(var(--spacing-unit) * 1.5)" }}>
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
      {!config?.hidePageHeader && (
        <PageHeader
          className="mb-0"
        icon={getPageIcon()}
        title={title}
        description={subtitle}
        actions={
          <>
            {(effectiveViewSwitchPosition === "header" || effectiveViewSwitchPosition === "both") &&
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
                (action) => !action.requiredPermission || hasPermission(action.requiredPermission)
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
                      action.className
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
            {config?.enableBulkActions === true &&
              viewModel.selectedItems.length > 0 &&
              config?.bulkActions
                ?.filter(
                  (action) => !action.requiredPermission || hasPermission(action.requiredPermission)
                )
                .map((action, index) => {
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
            {config?.enableBulkActions === true && viewModel.selectedItems.length > 0 && (
              <Button
                onClick={() => viewModel.setSelectedItems([])}
                variant="outline"
                size={getButtonSize()}
                className="flex-1 sm:flex-none"
              >
                {t("common.clearSelection")}
              </Button>
            )}
            {(!config ||
              config.enableBulkActions !== true ||
              viewModel.selectedItems.length === 0) &&
              !config?.hideActionButtons && (
                <>
                  <Button
                    onClick={viewModel.refresh}
                    variant="outline"
                    size={getButtonSize()}
                    className="flex-1 sm:flex-none"
                  >
                    {t("common.refresh")}
                  </Button>
                  {/* No className: the primary variant IS the primary treatment. */}
                  {showAddButton && (
                    <Button
                      onClick={handleCreateClick}
                      className="flex-1 sm:flex-none"
                      size={getButtonSize()}
                    >
                      {t("common.add")}
                    </Button>
                  )}
                </>
              )}
          </>
        }
      />
      )}

      {/* View Switcher & Toolbar */}
      {((config?.hidePageHeader &&
        (availableViewModes.length > 1 ||
          (effectiveDataExchange && !effectiveDataExchange.hideToolbarActions))) ||
        config?.toolbarContent ||
        effectiveViewSwitchPosition === "toolbar" ||
        effectiveViewSwitchPosition === "both") && (
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex flex-wrap items-center gap-2 min-w-0 basis-full sm:basis-auto sm:flex-1">
            {config?.toolbarContent}
          </div>
          {config?.hidePageHeader &&
            effectiveDataExchange &&
            !effectiveDataExchange.hideToolbarActions && (
              <div className="flex items-center gap-2 sm:ms-auto">
                <DataExchangeToolbarActions
                  entityKey={effectiveDataExchange.entityKey}
                  enableMultiSheetMigration={effectiveDataExchange.enableMultiSheetMigration}
                  multiSheetEntityKeys={effectiveDataExchange.multiSheetEntityKeys}
                  activeSearch={effectiveDataExchange.activeSearch ?? viewModel.searchValue}
                  activeFilters={effectiveDataExchange.activeFilters}
                  onImportComplete={() => viewModel.refresh()}
                  onOverlayOpenChange={setIsDataExchangeOpen}
                />
              </div>
            )}
          {(effectiveViewSwitchPosition === "toolbar" || effectiveViewSwitchPosition === "both") &&
            renderViewSwitcher("max-w-full sm:ms-auto")}
        </div>
      )}

      {/* Custom header content */}
      {config?.customHeaderContent && <div className="mb-6">{config.customHeaderContent}</div>}

      {/* Optional KPI summary cards strip */}
      {config?.kpiCards && (
        <div>
          {isStatGridItemsArray(config.kpiCards) ? (
            <StatGrid
              items={config.kpiCards}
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
            <StatGrid {...config.kpiCards} />
          ) : (
            <>{config.kpiCards}</>
          )}
        </div>
      )}

      {/* Optional counted status filter tabs */}
      {config?.statusTabs && config.statusTabs.length > 0 && (
        <CrudStatusTabs
          tabs={config.statusTabs}
          activeKey={config.activeStatusTab ?? config.statusTabs[0].key}
          onChange={(key) => config.onStatusTabChange?.(key)}
        />
      )}

      {/* Non-destructive error banner when background refresh fails while existing items remain visible */}
      {viewModel.error && viewModel.items.length > 0 && (
        <Alert
          variant="destructive"
          className="flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <AlertDescription className="text-sm">
              {viewModel.error}
            </AlertDescription>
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

      {activeViewMode === "CardGrid" ? (
        <CrudCardGridSection
          items={viewModel.items || []}
          columns={columns}
          loading={viewModel.loading}
          renderCardGridItem={config?.renderCardGridItem as any}
          renderRowActionButtons={renderRowActionButtons}
          cardGridClassName={config?.cardGridClassName}
          getCardClassName={config?.getCardClassName as any}
          emptyState={emptyState}
          emptyLabel={t("common.noData")}
        />
      ) : activeViewMode === "Kanban" ? (
        config?.customKanbanContent ? (
          <>{config.customKanbanContent}</>
        ) : config?.workflowKanbanConfig ? (
          <GenericWorkflowKanban
            config={config.workflowKanbanConfig as any}
            items={viewModel.items || []}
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
                        return raw === null || raw === undefined || raw === "" ? "Unassigned" : String(raw);
                      })
                    )
                  ).map((key) => ({
                    stageKey: String(key),
                    label: String(key),
                  }));

            return (
              <GenericWorkflowKanban
                config={{
                  stages: legacyStages.length > 0 ? legacyStages : [{ stageKey: "All", label: "All" }],
                  stageField: groupKey,
                  onMoveItem: (item: any, targetStageKey: string) => {
                    if (config?.onKanbanItemMove) {
                      config.onKanbanItemMove(item, targetStageKey);
                    }
                  },
                  renderCard: config?.renderKanbanCard as any,
                  getItemDisplayName: config?.getItemDisplayName as any,
                }}
                items={viewModel.items || []}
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
          loading={viewModel.loading}
          renderSplitListItem={config?.renderSplitListItem as any}
          renderSplitDetail={config?.renderSplitDetail as any}
          renderRowActionButtons={renderRowActionButtons}
          getItemDisplayName={config?.getItemDisplayName as any}
          defaultTitle={title}
          emptyState={emptyState}
          emptyLabel={t("common.noData")}
        />
      ) : (() => {
        const currentItems: any[] = viewModel.items || [];
        const explicitSelectedSplitItem =
          activeSplitRowId != null
            ? currentItems.find((r) => String(r?.id) === String(activeSplitRowId)) ?? null
            : null;
        const desktopInspectorItem =
          explicitSelectedSplitItem ??
          (config?.autoSelectFirstInSplit !== false ? currentItems[0] ?? null : null);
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
              title
          );
        };

        const renderOperationalInspectorBody = (item: any, includeHeader = true) => {
          if (config?.renderSplitDetail) {
            return config.renderSplitDetail(item, renderRowActionButtons(item));
          }
          return (
            <div className="space-y-4">
              {includeHeader && (
                <div className="flex items-center justify-between border-b border-nx-line pb-3">
                  <h3 className="text-base font-semibold text-nx-ink truncate">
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
                          "mt-1 font-medium text-nx-ink",
                          typeof detailRaw === "number" && "tabular-nums"
                        )}
                      >
                        {col.render ? col.render(detailRaw, item, idx) : String(detailRaw ?? "—")}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </div>
          );
        };

        const tableElement = (
          <TanStackCrudTable
            data={viewModel.items}
            columns={tableColumns}
            actions={actions}
            loading={viewModel.loading}
            selectable={config?.enableBulkActions === true}
            selectedItems={viewModel.selectedItems}
            onSelectionChange={
              config?.enableBulkActions === true ? viewModel.setSelectedItems : undefined
            }
            pagination={
              pagination && Number.isFinite(pagination.page) && Number.isFinite(pagination.pageSize)
                ? {
                    ...pagination,
                    currentPage: pagination.page,
                  }
                : undefined
            }
            onSearch={search?.onChange}
            searchValue={search?.value}
            searchInputRef={search?.inputRef}
            searchPlaceholder={search?.placeholder}
            searchDebounceMs={config?.searchConfig?.debounceMs}
            emptyMessage={emptyState || <EmptyState bare icon={Inbox} title={t("common.noData")} />}
            stickyActions={config?.stickyActions}
            renderActions={
              config?.renderActions ? (row) => config.renderActions?.(row as T) : undefined
            }
            renderMobileCard={
              config?.renderMobileCard
                ? (row, rowActions) =>
                    config.renderMobileCard?.(row as T, rowActions as CrudAction<T>[] | undefined)
                : undefined
            }
            selectedRowId={
              isOperationalSplit
                ? desktopInspectorItem
                  ? String(desktopInspectorItem.id ?? "")
                  : null
                : undefined
            }
            onRowClick={isOperationalSplit ? handleOperationalRowClick : undefined}
            {...(config?.customTableProps || {})}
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
        <GenericForm
          fields={createFieldsWithCustom || []}
          initialValues={config?.createInitialValues || {}}
          onSubmit={async (data) => {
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
                    "Custom field values could not be saved: this screen's create response did not return an id. entityTypeKey requires createItem to resolve to { id }."
                  );
                }
                // Let a save failure here propagate too — same reasoning as
                // above, same catch → setServerError path, same "don't close"
                // requirement.
                await getCustomFieldsExtensionOrThrow().saveValues(
                  config.entityTypeKey,
                  newId,
                  customFieldValues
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
        <GenericForm
          fields={editFieldsWithCustom || createFieldsWithCustom || []}
          onSubmit={async (data) => {
            if (!viewModel.editingItem) return;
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
                  customFieldValues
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
        </DialogContent>
      </Dialog>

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
      "entityTypeKey was set on a CrudConfig but the CustomFields extension is not registered — check that src/app/layout.tsx imports the CustomFields bootstrap module."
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
      (item) => typeof item === "object" && item !== null && "label" in item && "value" in item
    )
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
