import type { AppRouteManifestEntry } from "./types.ts";

export const academyRoutes: readonly AppRouteManifestEntry[] = [
  // Academy Operations
  {
    pattern: "/academy",
    binding: "menu_bound",
    menuRouteKey: "/academy",
    requiresTenantContext: true,
  },
  {
    pattern: "/academy/athletes",
    binding: "menu_bound",
    menuRouteKey: "/academy/athletes",
    requiresTenantContext: true,
  },
  {
    pattern: "/academy/attendance",
    binding: "menu_bound",
    menuRouteKey: "/academy/attendance",
    requiresTenantContext: true,
  },
  {
    pattern: "/academy/attendance/[sessionId]",
    binding: "menu_bound",
    menuRouteKey: "/academy/attendance",
    requiresTenantContext: true,
  },
  {
    pattern: "/academy/enrollments",
    binding: "menu_bound",
    menuRouteKey: "/academy/enrollments",
    requiresTenantContext: true,
  },
  {
    pattern: "/academy/fees-receivables",
    binding: "menu_bound",
    menuRouteKey: "/academy/fees-receivables",
    requiresTenantContext: true,
  },
  {
    pattern: "/academy/groups",
    binding: "menu_bound",
    menuRouteKey: "/academy/groups",
    requiresTenantContext: true,
  },
  {
    pattern: "/academy/groups/[id]",
    binding: "menu_bound",
    menuRouteKey: "/academy/groups",
    requiresTenantContext: true,
  },
  {
    pattern: "/academy/locations",
    binding: "menu_bound",
    menuRouteKey: "/academy/locations",
    requiresTenantContext: true,
  },
  {
    pattern: "/academy/offerings",
    binding: "menu_bound",
    menuRouteKey: "/academy/offerings",
    requiresTenantContext: true,
  },
  {
    pattern: "/academy/programs",
    binding: "menu_bound",
    menuRouteKey: "/academy/programs",
    requiresTenantContext: true,
  },
  {
    pattern: "/academy/reports",
    binding: "menu_bound",
    menuRouteKey: "/academy/reports",
    requiresTenantContext: true,
  },
  {
    pattern: "/academy/seasons",
    binding: "menu_bound",
    menuRouteKey: "/academy/seasons",
    requiresTenantContext: true,
  },
  {
    pattern: "/academy/sessions",
    binding: "menu_bound",
    menuRouteKey: "/academy/sessions",
    requiresTenantContext: true,
  },
  {
    pattern: "/academy/sessions/[id]",
    binding: "menu_bound",
    menuRouteKey: "/academy/sessions",
    requiresTenantContext: true,
  },
  {
    pattern: "/academy/setup/sports",
    binding: "menu_bound",
    menuRouteKey: "/academy/setup/sports",
    requiresTenantContext: true,
  },
  {
    pattern: "/academy/trials",
    binding: "menu_bound",
    menuRouteKey: "/academy/trials",
    requiresTenantContext: true,
  },
];
