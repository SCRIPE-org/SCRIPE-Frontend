import type { AppRouteManifestEntry } from "./types.ts";

export const customizationRoutes: readonly AppRouteManifestEntry[] = [
  // Custom Fields
  { pattern: "/custom-fields", binding: "menu_bound", menuRouteKey: "/custom-fields" },
  {
    pattern: "/custom-fields/entity-types",
    binding: "menu_bound",
    menuRouteKey: "/custom-fields/entity-types",
  },
  {
    pattern: "/custom-fields/field-groups",
    binding: "menu_bound",
    menuRouteKey: "/custom-fields/field-groups",
  },
  {
    pattern: "/custom-fields/option-sets",
    binding: "menu_bound",
    menuRouteKey: "/custom-fields/option-sets",
  },
  { pattern: "/custom-fields/security", binding: "menu_bound", menuRouteKey: "/custom-fields" },
  {
    pattern: "/custom-fields/value-types",
    binding: "menu_bound",
    menuRouteKey: "/custom-fields/value-types",
  },

  // Customization & Studio
  {
    pattern: "/customization/branding",
    binding: "menu_bound",
    menuRouteKey: "/customization/branding",
    requiresTenantContext: true,
  },
  {
    pattern: "/customization/gallery",
    binding: "menu_bound",
    menuRouteKey: "/customization/gallery",
    availability: "retired",
  },
  {
    pattern: "/customization/menus",
    binding: "menu_bound",
    menuRouteKey: "/customization/menus",
    availability: "retired",
  },
  {
    pattern: "/customization/menus/customize",
    binding: "menu_bound",
    menuRouteKey: "/customization/menus",
    availability: "deferred",
  },
  {
    pattern: "/customization/themes",
    binding: "menu_bound",
    menuRouteKey: "/customization/themes",
    availability: "retired",
  },
  {
    pattern: "/customizer",
    binding: "menu_bound",
    menuRouteKey: "/customizer",
    requiresTenantContext: true,
    availability: "retired",
  },
  // Retired embedded preview frames (`SCRIPE-825` / `VETO-825-02`: `frame-ancestors 'none'` everywhere).
  {
    pattern: "/dashboard-preview",
    binding: "menu_bound",
    menuRouteKey: "/customizer",
    availability: "retired",
  },
  {
    pattern: "/studio-preview",
    binding: "menu_bound",
    menuRouteKey: "/customizer",
    availability: "retired",
  },

  // Data Exchange (Tenant Context Required)
  {
    pattern: "/data-exchange",
    binding: "menu_bound",
    menuRouteKey: "/data-exchange",
    requiresTenantContext: true,
  },
  {
    pattern: "/data-exchange/jobs",
    binding: "menu_bound",
    menuRouteKey: "/data-exchange/jobs",
    requiresTenantContext: true,
  },
  {
    pattern: "/data-exchange/presets",
    binding: "menu_bound",
    menuRouteKey: "/data-exchange/presets",
    requiresTenantContext: true,
  },
];
