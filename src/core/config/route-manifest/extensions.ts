import type { AppRouteManifestEntry } from "./types.ts";

export const extensionsRoutes: readonly AppRouteManifestEntry[] = [
  // Integrations
  {
    pattern: "/integrations/apikeys",
    binding: "menu_bound",
    menuRouteKey: "/integrations/apikeys",
    requiresTenantContext: true,
  },
  {
    pattern: "/integrations/apikeys/[id]",
    binding: "menu_bound",
    menuRouteKey: "/integrations/apikeys",
    requiresTenantContext: true,
  },
  {
    pattern: "/integrations/apikeys/[id]/edit",
    binding: "menu_bound",
    menuRouteKey: "/integrations/apikeys",
    requiresTenantContext: true,
  },
  {
    pattern: "/integrations/webhooks",
    binding: "menu_bound",
    menuRouteKey: "/integrations/webhooks",
  },
  {
    pattern: "/integrations/webhooks/[id]",
    binding: "menu_bound",
    menuRouteKey: "/integrations/webhooks",
  },
  {
    pattern: "/integrations/webhooks/[id]/edit",
    binding: "menu_bound",
    menuRouteKey: "/integrations/webhooks",
    requiresTenantContext: true,
  },

  // Marketplace (deferred UI pending commercial launch readiness)
  {
    pattern: "/marketplace",
    binding: "menu_bound",
    menuRouteKey: "/marketplace",
    availability: "deferred",
  },
  {
    pattern: "/marketplace/categories",
    binding: "menu_bound",
    menuRouteKey: "/marketplace/categories",
    availability: "deferred",
  },
  {
    pattern: "/marketplace/developers",
    binding: "menu_bound",
    menuRouteKey: "/marketplace/developers",
    availability: "deferred",
  },
  {
    pattern: "/marketplace/financials",
    binding: "menu_bound",
    menuRouteKey: "/marketplace/financials",
    availability: "deferred",
  },
  {
    pattern: "/marketplace/my-earnings",
    binding: "menu_bound",
    menuRouteKey: "/marketplace/my-earnings",
    requiresTenantContext: true,
    availability: "deferred",
  },
  {
    pattern: "/marketplace/my-profile",
    binding: "menu_bound",
    menuRouteKey: "/marketplace/my-profile",
    requiresTenantContext: true,
    availability: "deferred",
  },
  {
    pattern: "/marketplace/my-submissions",
    binding: "menu_bound",
    menuRouteKey: "/marketplace/my-submissions",
    requiresTenantContext: true,
    availability: "deferred",
  },
  {
    pattern: "/marketplace/reviews",
    binding: "menu_bound",
    menuRouteKey: "/marketplace/reviews",
    availability: "deferred",
  },
  {
    pattern: "/marketplace/submissions",
    binding: "menu_bound",
    menuRouteKey: "/marketplace/submissions",
    availability: "deferred",
  },
  {
    pattern: "/marketplace/[id]",
    binding: "menu_bound",
    menuRouteKey: "/marketplace",
    availability: "deferred",
  },
];
