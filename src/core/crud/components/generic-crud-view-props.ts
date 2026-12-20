import type { PaginationInfo } from "@core/common/pagination";
import type { FieldConfig } from "@core/ui/forms/generic-form";
import type { CrudConfig } from "../crud-config";
import type { CrudDetailDrawerHelpers } from "../types";

/** View-only compatibility surface for screens that still supply individual props. */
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
