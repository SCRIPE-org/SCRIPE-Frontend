import type { AppRouteManifestEntry } from "./types.ts";

export const commercialRoutes: readonly AppRouteManifestEntry[] = [
  // Catalog & Pricing (Sovereign Commercial Workspace — Tenant Context Required)
  {
    pattern: "/catalog-pricing",
    binding: "menu_bound",
    menuRouteKey: "/catalog-pricing",
    requiresTenantContext: true,
  },
  {
    pattern: "/catalog-pricing/offerings",
    binding: "menu_bound",
    menuRouteKey: "/catalog-pricing/offerings",
    requiresTenantContext: true,
  },
  {
    pattern: "/catalog-pricing/quotes",
    binding: "menu_bound",
    menuRouteKey: "/catalog-pricing/quotes",
    requiresTenantContext: true,
  },

  // Finance (Sovereign Finance Workspace — Tenant Context Required)
  {
    pattern: "/finance",
    binding: "menu_bound",
    menuRouteKey: "/finance",
    requiresTenantContext: true,
  },
  {
    pattern: "/finance/receivables",
    binding: "menu_bound",
    menuRouteKey: "/finance/receivables",
    requiresTenantContext: true,
  },
  {
    pattern: "/finance/payments",
    binding: "menu_bound",
    menuRouteKey: "/finance/payments",
    requiresTenantContext: true,
  },

  // Compliance
  { pattern: "/compliance", binding: "menu_bound", menuRouteKey: "/compliance" },
  { pattern: "/compliance/consent", binding: "menu_bound", menuRouteKey: "/compliance/consent" },
  {
    pattern: "/compliance/data-inventory",
    binding: "menu_bound",
    menuRouteKey: "/compliance/data-inventory",
  },
  { pattern: "/compliance/dsr", binding: "menu_bound", menuRouteKey: "/compliance/dsr" },
  { pattern: "/compliance/dsr/[id]", binding: "menu_bound", menuRouteKey: "/compliance/dsr" },
  {
    pattern: "/compliance/regulations",
    binding: "menu_bound",
    menuRouteKey: "/compliance/regulations",
  },
  { pattern: "/compliance/reports", binding: "menu_bound", menuRouteKey: "/compliance/reports" },
  {
    pattern: "/compliance/reports/[id]",
    binding: "menu_bound",
    menuRouteKey: "/compliance/reports",
  },
  {
    pattern: "/compliance/retention",
    binding: "menu_bound",
    menuRouteKey: "/compliance/retention",
  },
];
