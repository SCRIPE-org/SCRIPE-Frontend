import type { AppRouteManifestEntry } from "./types.ts";

export const partiesRoutes: readonly AppRouteManifestEntry[] = [
  // Party Kernel
  { pattern: "/party-kernel", binding: "menu_bound", menuRouteKey: "/party-kernel" },
  { pattern: "/party-kernel/contact-points", binding: "menu_bound", menuRouteKey: "/party-kernel" },
  {
    pattern: "/party-kernel/merge-candidates",
    binding: "menu_bound",
    menuRouteKey: "/party-kernel",
  },
  {
    pattern: "/party-kernel/parties",
    binding: "menu_bound",
    menuRouteKey: "/party-kernel/parties",
  },
  {
    pattern: "/party-kernel/parties/[id]",
    binding: "menu_bound",
    menuRouteKey: "/party-kernel/parties",
  },
  {
    pattern: "/party-kernel/party-organizations",
    binding: "menu_bound",
    menuRouteKey: "/party-kernel",
  },
  { pattern: "/party-kernel/party-people", binding: "menu_bound", menuRouteKey: "/party-kernel" },
  {
    pattern: "/party-kernel/party-relationships",
    binding: "menu_bound",
    menuRouteKey: "/party-kernel",
  },
  { pattern: "/party-kernel/party-roles", binding: "menu_bound", menuRouteKey: "/party-kernel" },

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
