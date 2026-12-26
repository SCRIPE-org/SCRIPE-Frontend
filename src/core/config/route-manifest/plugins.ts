import type { AppRouteManifestEntry } from "./types.ts";

export const pluginsRoutes: readonly AppRouteManifestEntry[] = [
  // Plugins
  {
    pattern: "/plugins/catalog",
    binding: "menu_bound",
    menuRouteKey: "/plugins/catalog",
    requiresTenantContext: true,
  },
  { pattern: "/plugins/definitions", binding: "menu_bound", menuRouteKey: "/plugins/definitions" },
  {
    pattern: "/plugins/installed",
    binding: "menu_bound",
    menuRouteKey: "/plugins/installed",
    requiresTenantContext: true,
  },
  { pattern: "/plugins/logs", binding: "menu_bound", menuRouteKey: "/plugins/logs" },
  {
    pattern: "/plugins/[installationId]",
    binding: "menu_bound",
    menuRouteKey: "/plugins/installed",
    requiresTenantContext: true,
  },
  {
    pattern: "/plugins/[installationId]/logs",
    binding: "menu_bound",
    menuRouteKey: "/plugins/installed",
    requiresTenantContext: true,
  },
  {
    pattern: "/plugins/[installationId]/settings",
    binding: "menu_bound",
    menuRouteKey: "/plugins/installed",
    requiresTenantContext: true,
  },
];
