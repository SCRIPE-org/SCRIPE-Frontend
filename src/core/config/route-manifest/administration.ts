import type { AppRouteManifestEntry } from "./types.ts";

export const administrationRoutes: readonly AppRouteManifestEntry[] = [
  // ── Menu-Bound Module Routes ──────────────────────────────────────────────
  // Identity & Admin Workspace
  { pattern: "/admins", binding: "menu_bound", menuRouteKey: "/admins" },
  { pattern: "/analytics", binding: "menu_bound", menuRouteKey: "/analytics" },
  { pattern: "/analytics/events", binding: "menu_bound", menuRouteKey: "/analytics/events" },
  { pattern: "/audit", binding: "menu_bound", menuRouteKey: "/audit" },
  { pattern: "/dashboard", binding: "menu_bound", menuRouteKey: "/overview" },
  {
    pattern: "/domains",
    binding: "menu_bound",
    menuRouteKey: "/domains",
    requiresTenantContext: true,
  },
  { pattern: "/media", binding: "menu_bound", menuRouteKey: "/media", availability: "deferred" },
  { pattern: "/overview", binding: "menu_bound", menuRouteKey: "/overview" },
  { pattern: "/platform-health", binding: "menu_bound", menuRouteKey: "/platform-health" },
  { pattern: "/recycle-bin", binding: "menu_bound", menuRouteKey: "/recycle-bin" },
  { pattern: "/roles", binding: "menu_bound", menuRouteKey: "/roles" },
  { pattern: "/roles/[id]", binding: "menu_bound", menuRouteKey: "/roles" },
  { pattern: "/security", binding: "menu_bound", menuRouteKey: "/security" },
  { pattern: "/tenants", binding: "menu_bound", menuRouteKey: "/tenants" },
  { pattern: "/tenants/create", binding: "menu_bound", menuRouteKey: "/tenants" },
  { pattern: "/tenants/[id]", binding: "menu_bound", menuRouteKey: "/tenants" },
  { pattern: "/user-groups", binding: "menu_bound", menuRouteKey: "/user-groups" },
  { pattern: "/user-groups/[id]", binding: "menu_bound", menuRouteKey: "/user-groups" },
  {
    pattern: "/customer-accounts",
    binding: "menu_bound",
    menuRouteKey: "/customer-accounts",
    requiresTenantContext: true,
  },
  {
    pattern: "/settings/permissions",
    binding: "menu_bound",
    menuRouteKey: "/settings/permissions",
  },
  {
    pattern: "/settings/identity-providers",
    binding: "menu_bound",
    menuRouteKey: "/settings/identity-providers",
  },
  {
    pattern: "/settings/identity-providers/create",
    binding: "menu_bound",
    menuRouteKey: "/settings/identity-providers",
  },
  {
    pattern: "/settings/identity-providers/[id]",
    binding: "menu_bound",
    menuRouteKey: "/settings/identity-providers",
  },
  { pattern: "/settings/oauth-apps", binding: "menu_bound", menuRouteKey: "/settings/oauth-apps" },
  {
    pattern: "/settings/oauth-apps/create",
    binding: "menu_bound",
    menuRouteKey: "/settings/oauth-apps",
  },
  {
    pattern: "/settings/oauth-apps/[id]",
    binding: "menu_bound",
    menuRouteKey: "/settings/oauth-apps",
  },

  // Communication
  {
    pattern: "/communication/message-composer",
    binding: "menu_bound",
    menuRouteKey: "/communication/message-composer",
  },
  {
    pattern: "/communication/notifications",
    binding: "menu_bound",
    menuRouteKey: "/communication/notifications",
  },
  {
    pattern: "/communication/templates",
    binding: "menu_bound",
    menuRouteKey: "/communication/templates",
  },
  {
    pattern: "/communication/templates/new",
    binding: "menu_bound",
    menuRouteKey: "/communication/templates",
  },
  {
    pattern: "/communication/templates/[id]/edit",
    binding: "menu_bound",
    menuRouteKey: "/communication/templates",
  },
];
