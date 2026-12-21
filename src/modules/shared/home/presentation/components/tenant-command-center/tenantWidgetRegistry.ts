import { SYSTEM_PERMISSIONS, type PermissionCode } from "@core/common/types/permissions";
import type {
  TenantWidgetDefinition,
  TenantWidgetId,
  TenantOverviewLayout,
  TenantOverviewWidgetItem,
  TenantWidgetColSpan,
} from "./tenantCustomizationTypes";

/**
 * Runtime authorization and module-entitlement context used to gate overview widgets.
 */
export interface WidgetAccessContext {
  hasPermission: (permission: PermissionCode) => boolean;
  isModuleEnabled?: (moduleKey: string) => boolean;
}

/**
 * 12-Column Responsive Tailwind grid classes.
 * Static literal mapping ensures Tailwind does not purge classes.
 */
export const COL_SPAN_CLASSES: Record<TenantWidgetColSpan, string> = {
  3: "col-span-1 md:col-span-1 lg:col-span-3",
  4: "col-span-1 md:col-span-1 lg:col-span-4",
  6: "col-span-1 md:col-span-1 lg:col-span-6",
  8: "col-span-1 md:col-span-2 lg:col-span-8",
  12: "col-span-1 md:col-span-2 lg:col-span-12",
};

/**
 * Registry of all available widgets in the Tenant Command Center.
 * Every widget here connects directly to verified live tenant data sources.
 */
export const TENANT_WIDGET_REGISTRY: TenantWidgetDefinition[] = [
  {
    id: "heroBanner",
    titleKey: "tenantCommandCenter.widgets.heroBannerTitle",
    descriptionKey: "tenantCommandCenter.widgets.heroBannerDesc",
    category: "overview",
    iconName: "Sparkles",
    defaultColSpan: 12,
    minColSpan: 4,
    maxColSpan: 12,
    singleton: true,
    requiredPermission: SYSTEM_PERMISSIONS.DASHBOARD_VIEW,
    supportsCustomTitle: true,
  },
  {
    id: "kpiCards",
    titleKey: "tenantCommandCenter.widgets.kpiCardsTitle",
    descriptionKey: "tenantCommandCenter.widgets.kpiCardsDesc",
    category: "overview",
    iconName: "TrendingUp",
    defaultColSpan: 12,
    minColSpan: 4,
    maxColSpan: 12,
    singleton: true,
    requiredPermission: SYSTEM_PERMISSIONS.DASHBOARD_VIEW,
    supportsCustomTitle: true,
  },
  {
    id: "getStarted",
    titleKey: "tenantCommandCenter.widgets.getStartedTitle",
    descriptionKey: "tenantCommandCenter.widgets.getStartedDesc",
    category: "operations",
    iconName: "Compass",
    defaultColSpan: 8,
    minColSpan: 4,
    maxColSpan: 12,
    singleton: true,
    requiredPermission: SYSTEM_PERMISSIONS.DASHBOARD_VIEW,
    supportsCustomTitle: true,
  },
  {
    id: "needsAttention",
    titleKey: "tenantCommandCenter.widgets.needsAttentionTitle",
    descriptionKey: "tenantCommandCenter.widgets.needsAttentionDesc",
    category: "operations",
    iconName: "AlertTriangle",
    defaultColSpan: 4,
    minColSpan: 3,
    maxColSpan: 12,
    singleton: true,
    requiredPermission: SYSTEM_PERMISSIONS.DASHBOARD_VIEW,
    supportsCustomTitle: true,
  },
  {
    id: "products",
    titleKey: "tenantCommandCenter.widgets.productsTitle",
    descriptionKey: "tenantCommandCenter.widgets.productsDesc",
    category: "operations",
    iconName: "Layers",
    defaultColSpan: 8,
    minColSpan: 4,
    maxColSpan: 12,
    singleton: true,
    requiredPermission: SYSTEM_PERMISSIONS.DASHBOARD_VIEW,
    supportsCustomTitle: true,
  },
  {
    id: "quickActions",
    titleKey: "tenantCommandCenter.widgets.quickActionsTitle",
    descriptionKey: "tenantCommandCenter.widgets.quickActionsDesc",
    category: "productivity",
    iconName: "Zap",
    defaultColSpan: 4,
    minColSpan: 3,
    maxColSpan: 12,
    singleton: true,
    requiredPermission: SYSTEM_PERMISSIONS.DASHBOARD_VIEW,
    supportsCustomTitle: true,
  },
  {
    id: "usageGrid",
    titleKey: "tenantCommandCenter.widgets.usageGridTitle",
    descriptionKey: "tenantCommandCenter.widgets.usageGridDesc",
    category: "analytics",
    iconName: "PieChart",
    defaultColSpan: 8,
    minColSpan: 4,
    maxColSpan: 12,
    singleton: true,
    requiredPermission: SYSTEM_PERMISSIONS.DASHBOARD_VIEW,
    supportsCustomTitle: true,
  },
  {
    id: "recentActivity",
    titleKey: "tenantCommandCenter.widgets.recentActivityTitle",
    descriptionKey: "tenantCommandCenter.widgets.recentActivityDesc",
    category: "operations",
    iconName: "History",
    defaultColSpan: 4,
    minColSpan: 3,
    maxColSpan: 12,
    singleton: true,
    requiredPermission: SYSTEM_PERMISSIONS.DASHBOARD_VIEW,
    supportsCustomTitle: true,
  },
  {
    id: "activityCharts",
    titleKey: "tenantCommandCenter.widgets.activityChartsTitle",
    descriptionKey: "tenantCommandCenter.widgets.activityChartsDesc",
    category: "analytics",
    iconName: "BarChart3",
    defaultColSpan: 8,
    minColSpan: 4,
    maxColSpan: 12,
    singleton: true,
    requiredPermission: SYSTEM_PERMISSIONS.DASHBOARD_VIEW,
    supportsCustomTitle: true,
    supportsChartType: true,
  },
  {
    id: "systemNotices",
    titleKey: "tenantCommandCenter.widgets.systemNoticesTitle",
    descriptionKey: "tenantCommandCenter.widgets.systemNoticesDesc",
    category: "overview",
    iconName: "Bell",
    defaultColSpan: 4,
    minColSpan: 3,
    maxColSpan: 12,
    singleton: true,
    requiredPermission: SYSTEM_PERMISSIONS.DASHBOARD_VIEW,
    supportsCustomTitle: true,
  },
  {
    id: "successPartner",
    titleKey: "tenantCommandCenter.widgets.successPartnerTitle",
    descriptionKey: "tenantCommandCenter.widgets.successPartnerDesc",
    category: "people",
    iconName: "Headphones",
    defaultColSpan: 4,
    minColSpan: 3,
    maxColSpan: 12,
    singleton: true,
    requiredPermission: SYSTEM_PERMISSIONS.DASHBOARD_VIEW,
    supportsCustomTitle: true,
  },
];

/**
 * Standard Production Default Layout
 * Faithfully mirrors the pre-customization Tenant Command Center arrangement.
 */
export const DEFAULT_TENANT_OVERVIEW_LAYOUT: TenantOverviewLayout = {
  version: 1,
  widgets: [
    { id: "widget-hero", widgetId: "heroBanner", colSpan: 12, visible: true },
    { id: "widget-kpis", widgetId: "kpiCards", colSpan: 12, visible: true },
    { id: "widget-steps", widgetId: "getStarted", colSpan: 8, visible: true },
    { id: "widget-attention", widgetId: "needsAttention", colSpan: 4, visible: true },
    { id: "widget-products", widgetId: "products", colSpan: 8, visible: true },
    { id: "widget-actions", widgetId: "quickActions", colSpan: 4, visible: true },
    { id: "widget-usage", widgetId: "usageGrid", colSpan: 8, visible: true },
    { id: "widget-activity", widgetId: "recentActivity", colSpan: 4, visible: true },
    { id: "widget-charts", widgetId: "activityCharts", colSpan: 8, visible: true },
    { id: "widget-notices", widgetId: "systemNotices", colSpan: 4, visible: true },
    { id: "widget-partner", widgetId: "successPartner", colSpan: 4, visible: true },
  ],
};

/**
 * Look up widget definition by ID.
 */
export function getWidgetDefinition(widgetId: TenantWidgetId): TenantWidgetDefinition | undefined {
  return TENANT_WIDGET_REGISTRY.find((w) => w.id === widgetId);
}

/**
 * Fail-closed eligibility check enforcing declared `requiredPermission` and
 * `requiredModule` constraints on a tenant overview widget definition.
 */
export function isWidgetEligible(
  definition: TenantWidgetDefinition | undefined,
  access: WidgetAccessContext,
): boolean {
  if (!definition) return false;

  if (
    definition.requiredPermission &&
    !access.hasPermission(definition.requiredPermission as PermissionCode)
  ) {
    return false;
  }

  if (definition.requiredModule) {
    if (!access.isModuleEnabled || !access.isModuleEnabled(definition.requiredModule)) {
      return false;
    }
  }

  return true;
}

/**
 * Returns registered widget definitions authorized for the supplied access context.
 */
export function getEligibleWidgetDefinitions(
  access: WidgetAccessContext,
  registry: readonly TenantWidgetDefinition[] = TENANT_WIDGET_REGISTRY,
): TenantWidgetDefinition[] {
  return registry.filter((def) => isWidgetEligible(def, access));
}

/**
 * Clamp a column span to legal bounds for the widget.
 */
export function clampColSpan(widgetId: TenantWidgetId, span: number): TenantWidgetColSpan {
  const def = getWidgetDefinition(widgetId);
  if (!def) return 12;

  const validSpans: TenantWidgetColSpan[] = [3, 4, 6, 8, 12];
  const matchingSpan = validSpans.find((s) => s === span) ?? def.defaultColSpan;

  if (matchingSpan < def.minColSpan) return def.minColSpan;
  if (matchingSpan > def.maxColSpan) return def.maxColSpan;
  return matchingSpan;
}

/**
 * Estimated row span based on widget type, colSpan, and edit mode.
 * Provides accurate initial layout to prevent any SSR or hydration shift.
 */
export function getEstimatedRowSpan(
  widgetId: TenantWidgetId,
  colSpan: TenantWidgetColSpan,
  isEditing = false,
): number {
  const editOffset = isEditing ? 3 : 0;

  switch (widgetId) {
    case "heroBanner":
      return (colSpan >= 12 ? 11 : colSpan >= 8 ? 13 : 16) + editOffset;
    case "kpiCards":
      return (colSpan >= 12 ? 10 : colSpan >= 8 ? 16 : 24) + editOffset;
    case "getStarted":
      return (colSpan >= 12 ? 16 : colSpan >= 8 ? 20 : 25) + editOffset;
    case "needsAttention":
      return (colSpan >= 12 ? 11 : colSpan >= 8 ? 13 : 17) + editOffset;
    case "products":
      return (colSpan >= 12 ? 15 : colSpan >= 8 ? 18 : 23) + editOffset;
    case "quickActions":
      return (colSpan >= 12 ? 7 : colSpan >= 8 ? 8 : 9) + editOffset;
    case "usageGrid":
      return (colSpan >= 12 ? 16 : colSpan >= 8 ? 18 : 24) + editOffset;
    case "recentActivity":
      return (colSpan >= 12 ? 13 : colSpan >= 8 ? 15 : 18) + editOffset;
    case "activityCharts":
      return (colSpan >= 12 ? 16 : colSpan >= 8 ? 18 : 22) + editOffset;
    case "systemNotices":
      return (colSpan >= 12 ? 12 : colSpan >= 8 ? 14 : 16) + editOffset;
    case "successPartner":
      return (colSpan >= 12 ? 11 : colSpan >= 8 ? 13 : 16) + editOffset;
    default:
      return 16 + editOffset;
  }
}

const INSTANCE_ID_PATTERN = /^[a-zA-Z0-9_-]{1,64}$/;
const ALLOWED_CHART_TYPES = new Set<"area" | "bar" | "line">(["area", "bar", "line"]);
const MAX_CUSTOM_TITLE_LENGTH = 100;

type SanitizableOverviewWidgetInput = {
  id: string;
  widgetId: string;
  colSpan: number;
  visible: boolean;
  customTitle?: string | null;
  settings?: Record<string, unknown> | null;
};

/**
 * Normalizes overview widgets to satisfy the strict backend contract enforced by
 * `OverviewLayoutPolicyHelper` (`PUT /api/v1/tenant-settings/overview-layout`):
 * - Filters to approved `TENANT_WIDGET_REGISTRY` IDs and deduplicates singletons.
 * - Ensures unique instance IDs matching `^[a-zA-Z0-9_-]{1,64}$`.
 * - Clamps `colSpan` to `{3, 4, 6, 8, 12}` within `[minColSpan, maxColSpan]`.
 * - Trims `customTitle` to max 100 chars and omits empty titles.
 * - Emits `settings: { chartType: "area" | "bar" | "line" }` strictly on `activityCharts`,
 *   stripping `itemLimit` and all other unsupported keys.
 */
export function sanitizeOverviewWidgetsForApi(
  widgets: readonly SanitizableOverviewWidgetInput[],
): TenantOverviewWidgetItem[] {
  const seenInstanceIds = new Set<string>();
  const seenWidgetIds = new Set<TenantWidgetId>();
  const result: TenantOverviewWidgetItem[] = [];

  for (const item of widgets) {
    if (!item || typeof item.widgetId !== "string") continue;

    const def = getWidgetDefinition(item.widgetId.trim() as TenantWidgetId);
    if (!def) continue;

    if (def.singleton && seenWidgetIds.has(def.id)) continue;
    seenWidgetIds.add(def.id);

    const rawId = typeof item.id === "string" ? item.id.trim() : "";
    let safeId = INSTANCE_ID_PATTERN.test(rawId) ? rawId : `widget-${def.id}`;
    if (seenInstanceIds.has(safeId)) {
      const baseId = `widget-${def.id}`.slice(0, 60);
      let suffix = 1;
      safeId = baseId;
      while (seenInstanceIds.has(safeId)) {
        safeId = `${baseId}-${suffix++}`;
      }
    }
    seenInstanceIds.add(safeId);

    const normalized: TenantOverviewWidgetItem = {
      id: safeId,
      widgetId: def.id,
      colSpan: clampColSpan(def.id, item.colSpan),
      visible: Boolean(item.visible),
    };

    if (typeof item.customTitle === "string") {
      const trimmedTitle = item.customTitle.trim().slice(0, MAX_CUSTOM_TITLE_LENGTH).trim();
      if (trimmedTitle.length > 0) {
        normalized.customTitle = trimmedTitle;
      }
    }

    if (def.supportsChartType && item.settings && typeof item.settings === "object") {
      const rawChartType = item.settings.chartType;
      if (typeof rawChartType === "string") {
        const chartType = rawChartType.trim().toLowerCase() as "area" | "bar" | "line";
        if (ALLOWED_CHART_TYPES.has(chartType)) {
          normalized.settings = { chartType };
        }
      }
    }

    result.push(normalized);
  }

  return result;
}
