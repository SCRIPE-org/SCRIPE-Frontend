import { describe, it, expect } from "vitest";
import { SYSTEM_PERMISSIONS } from "@core/common/types/permissions";
import {
  TENANT_WIDGET_REGISTRY,
  DEFAULT_TENANT_OVERVIEW_LAYOUT,
  getWidgetDefinition,
  getEligibleWidgetDefinitions,
  isWidgetEligible,
  clampColSpan,
  COL_SPAN_CLASSES,
  getEstimatedRowSpan,
  sanitizeOverviewWidgetsForApi,
} from "./tenantWidgetRegistry";
import type { TenantWidgetId } from "./tenantCustomizationTypes";

describe("Tenant Widget Registry & Customization Domain", () => {
  it("registers exactly 11 production tenant overview widgets", () => {
    expect(TENANT_WIDGET_REGISTRY).toHaveLength(11);

    const ids = TENANT_WIDGET_REGISTRY.map((w) => w.id);
    expect(ids).toContain("heroBanner");
    expect(ids).toContain("kpiCards");
    expect(ids).toContain("getStarted");
    expect(ids).toContain("needsAttention");
    expect(ids).toContain("products");
    expect(ids).toContain("quickActions");
    expect(ids).toContain("usageGrid");
    expect(ids).toContain("recentActivity");
    expect(ids).toContain("activityCharts");
    expect(ids).toContain("systemNotices");
    expect(ids).toContain("successPartner");
  });

  it("ensures every registered widget has valid categories and dimensions", () => {
    for (const widget of TENANT_WIDGET_REGISTRY) {
      expect(widget.titleKey).toBeTruthy();
      expect(widget.descriptionKey).toBeTruthy();
      expect(widget.category).toMatch(/^(overview|analytics|operations|productivity|people)$/);
      expect([3, 4, 6, 8, 12]).toContain(widget.defaultColSpan);
      expect(widget.minColSpan).toBeLessThanOrEqual(widget.maxColSpan);
      expect(widget.defaultColSpan).toBeGreaterThanOrEqual(widget.minColSpan);
      expect(widget.defaultColSpan).toBeLessThanOrEqual(widget.maxColSpan);
    }
  });

  it("provides a valid production default layout matching the operational sequence", () => {
    expect(DEFAULT_TENANT_OVERVIEW_LAYOUT.version).toBe(1);
    expect(DEFAULT_TENANT_OVERVIEW_LAYOUT.widgets).toHaveLength(11);

    for (const item of DEFAULT_TENANT_OVERVIEW_LAYOUT.widgets) {
      const def = getWidgetDefinition(item.widgetId);
      expect(def).toBeDefined();
      expect(item.visible).toBe(true);
      expect([3, 4, 6, 8, 12]).toContain(item.colSpan);
    }

    // Hero and KPIs span the full 12 columns
    expect(DEFAULT_TENANT_OVERVIEW_LAYOUT.widgets[0].colSpan).toBe(12);
    expect(DEFAULT_TENANT_OVERVIEW_LAYOUT.widgets[1].colSpan).toBe(12);
  });

  it("retrieves widget definitions correctly via getWidgetDefinition", () => {
    const hero = getWidgetDefinition("heroBanner");
    expect(hero).toBeDefined();
    expect(hero?.category).toBe("overview");

    const nonExistent = getWidgetDefinition("invalidWidget" as TenantWidgetId);
    expect(nonExistent).toBeUndefined();
  });

  it("clamps column spans to widget constraints via clampColSpan", () => {
    // heroBanner supports responsive widths (min 4, max 12)
    expect(clampColSpan("heroBanner", 3)).toBe(4); // Clamped up to min 4
    expect(clampColSpan("heroBanner", 4)).toBe(4);
    expect(clampColSpan("heroBanner", 6)).toBe(6);
    expect(clampColSpan("heroBanner", 8)).toBe(8);
    expect(clampColSpan("heroBanner", 12)).toBe(12);

    // quickActions can be 3, 4, 6, 8, 12 (min 3, max 12)
    expect(clampColSpan("quickActions", 3)).toBe(3);
    expect(clampColSpan("quickActions", 4)).toBe(4);
    expect(clampColSpan("quickActions", 6)).toBe(6);
    expect(clampColSpan("quickActions", 8)).toBe(8);
    expect(clampColSpan("quickActions", 12)).toBe(12);

    // getStarted can be 4, 6, 8, 12 (min 4, max 12)
    expect(clampColSpan("getStarted", 3)).toBe(4); // Clamped up to min 4
  });

  it("provides valid Tailwind responsive classes for all allowed column spans", () => {
    expect(COL_SPAN_CLASSES[3]).toContain("lg:col-span-3");
    expect(COL_SPAN_CLASSES[4]).toContain("lg:col-span-4");
    expect(COL_SPAN_CLASSES[6]).toContain("lg:col-span-6");
    expect(COL_SPAN_CLASSES[8]).toContain("lg:col-span-8");
    expect(COL_SPAN_CLASSES[12]).toContain("lg:col-span-12");
  });

  it("calculates accurate estimated row spans for dense masonry layout", () => {
    // Shorter widgets have smaller row spans
    expect(getEstimatedRowSpan("quickActions", 4)).toBe(9);
    expect(getEstimatedRowSpan("quickActions", 12)).toBe(7);

    // Taller widgets have larger row spans
    expect(getEstimatedRowSpan("kpiCards", 4)).toBe(24);
    expect(getEstimatedRowSpan("getStarted", 4)).toBe(25);

    // Edit mode adds headroom for customization toolbar
    expect(getEstimatedRowSpan("quickActions", 4, true)).toBe(12);
    expect(getEstimatedRowSpan("kpiCards", 4, true)).toBe(27);

    // All registered widgets return positive row spans >= 4
    for (const widget of TENANT_WIDGET_REGISTRY) {
      const span = getEstimatedRowSpan(widget.id, widget.defaultColSpan);
      expect(span).toBeGreaterThanOrEqual(4);
    }
  });

  it("removes legacy supportsItemLimit capability from all widget definitions", () => {
    for (const widget of TENANT_WIDGET_REGISTRY) {
      expect("supportsItemLimit" in widget).toBe(false);
    }
  });

  it("sanitizes widgets to enforce activityCharts-only chartType settings and backend bounds", () => {
    const sanitized = sanitizeOverviewWidgetsForApi([
      {
        id: "bad id with spaces!",
        widgetId: "heroBanner",
        colSpan: 3, // below minColSpan 4 -> clamped to 4
        visible: true,
        customTitle: `  ${"A".repeat(120)}  `,
        settings: { itemLimit: 5, chartType: "bar" },
      },
      {
        id: "duplicate-hero",
        widgetId: "heroBanner",
        colSpan: 12,
        visible: true,
      },
      {
        id: "unknown-widget",
        widgetId: "legacyInjectedWidget",
        colSpan: 6,
        visible: true,
      },
      {
        id: "charts-1",
        widgetId: "activityCharts",
        colSpan: 8,
        visible: true,
        customTitle: "   ",
        settings: { chartType: " Line ", itemLimit: 8, theme: "dark" },
      },
      {
        id: "activity-1",
        widgetId: "recentActivity",
        colSpan: 4,
        visible: false,
        settings: { itemLimit: 10 },
      },
    ]);

    expect(sanitized).toHaveLength(3);
    expect(sanitized[0]).toEqual({
      id: "widget-heroBanner",
      widgetId: "heroBanner",
      colSpan: 4,
      visible: true,
      customTitle: "A".repeat(100),
    });
    expect("settings" in sanitized[0]).toBe(false);

    expect(sanitized[1]).toEqual({
      id: "charts-1",
      widgetId: "activityCharts",
      colSpan: 8,
      visible: true,
      settings: { chartType: "line" },
    });
    expect("customTitle" in sanitized[1]).toBe(false);

    expect(sanitized[2]).toEqual({
      id: "activity-1",
      widgetId: "recentActivity",
      colSpan: 4,
      visible: false,
    });
    expect("settings" in sanitized[2]).toBe(false);
  });

  it("drops invalid chartType values on activityCharts", () => {
    const sanitized = sanitizeOverviewWidgetsForApi([
      {
        id: "charts-invalid",
        widgetId: "activityCharts",
        colSpan: 8,
        visible: true,
        settings: { chartType: "pie" },
      },
    ]);

    expect(sanitized).toEqual([
      {
        id: "charts-invalid",
        widgetId: "activityCharts",
        colSpan: 8,
        visible: true,
      },
    ]);
    expect("settings" in sanitized[0]).toBe(false);
  });

  it("declares dashboard.view permission on every core overview widget and enforces fail-closed eligibility", () => {
    for (const widget of TENANT_WIDGET_REGISTRY) {
      expect(widget.requiredPermission).toBe(SYSTEM_PERMISSIONS.DASHBOARD_VIEW);
    }

    expect(
      getEligibleWidgetDefinitions({ hasPermission: () => false }),
    ).toHaveLength(0);
    expect(
      getEligibleWidgetDefinitions({
        hasPermission: (p) => p === SYSTEM_PERMISSIONS.DASHBOARD_VIEW,
      }),
    ).toHaveLength(11);

    const moduleGatedDef = {
      ...TENANT_WIDGET_REGISTRY[0],
      requiredPermission: SYSTEM_PERMISSIONS.DASHBOARD_VIEW,
      requiredModule: "venue",
    };

    expect(
      isWidgetEligible(moduleGatedDef, {
        hasPermission: (p) => p === SYSTEM_PERMISSIONS.DASHBOARD_VIEW,
      }),
    ).toBe(false);
    expect(
      isWidgetEligible(moduleGatedDef, {
        hasPermission: (p) => p === SYSTEM_PERMISSIONS.DASHBOARD_VIEW,
        isModuleEnabled: (mod) => mod === "academy",
      }),
    ).toBe(false);
    expect(
      isWidgetEligible(moduleGatedDef, {
        hasPermission: (p) => p === SYSTEM_PERMISSIONS.DASHBOARD_VIEW,
        isModuleEnabled: (mod) => mod === "venue",
      }),
    ).toBe(true);
    expect(
      isWidgetEligible(moduleGatedDef, {
        hasPermission: () => false,
        isModuleEnabled: (mod) => mod === "venue",
      }),
    ).toBe(false);
    expect(isWidgetEligible(undefined, { hasPermission: () => true })).toBe(false);
  });
});
