import type { AppRouteManifestEntry } from "./types.ts";

export const crmRoutes: readonly AppRouteManifestEntry[] = [
  // CRM
  {
    pattern: "/crm",
    binding: "menu_bound",
    menuRouteKey: "/crm",
    requiresTenantContext: true,
  },
  {
    pattern: "/crm/accounts",
    binding: "menu_bound",
    menuRouteKey: "/crm/accounts",
    requiresTenantContext: true,
  },
  {
    pattern: "/crm/accounts/[id]",
    binding: "menu_bound",
    menuRouteKey: "/crm/accounts",
    requiresTenantContext: true,
  },
  {
    pattern: "/crm/activities",
    binding: "menu_bound",
    menuRouteKey: "/crm/activities",
    requiresTenantContext: true,
  },
  {
    pattern: "/crm/contacts",
    binding: "menu_bound",
    menuRouteKey: "/crm/contacts",
    requiresTenantContext: true,
  },
  {
    pattern: "/crm/contacts/[id]",
    binding: "menu_bound",
    menuRouteKey: "/crm/contacts",
    requiresTenantContext: true,
  },
  {
    pattern: "/crm/leads",
    binding: "menu_bound",
    menuRouteKey: "/crm/leads",
    requiresTenantContext: true,
  },
  {
    pattern: "/crm/leads/[id]",
    binding: "menu_bound",
    menuRouteKey: "/crm/leads",
    requiresTenantContext: true,
  },
  {
    pattern: "/crm/opportunities",
    binding: "menu_bound",
    menuRouteKey: "/crm/opportunities",
    requiresTenantContext: true,
  },
  {
    pattern: "/crm/opportunities/[id]",
    binding: "menu_bound",
    menuRouteKey: "/crm/opportunities",
    requiresTenantContext: true,
  },
  {
    pattern: "/crm/pipelines",
    binding: "menu_bound",
    menuRouteKey: "/crm/pipelines",
    requiresTenantContext: true,
  },
  {
    pattern: "/crm/reports",
    binding: "menu_bound",
    menuRouteKey: "/crm/reports",
    requiresTenantContext: true,
  },
  {
    pattern: "/crm/settings",
    binding: "menu_bound",
    menuRouteKey: "/crm/settings",
    requiresTenantContext: true,
  },
];
