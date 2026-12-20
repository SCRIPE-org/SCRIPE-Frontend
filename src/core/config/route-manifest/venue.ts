import type { AppRouteManifestEntry } from "./types.ts";

export const venueRoutes: readonly AppRouteManifestEntry[] = [
  // Venue Operations
  {
    pattern: "/venue",
    binding: "menu_bound",
    menuRouteKey: "/venue",
    requiresTenantContext: true,
  },
  {
    pattern: "/venue/attention",
    binding: "menu_bound",
    menuRouteKey: "/venue/attention",
    requiresTenantContext: true,
  },
  {
    pattern: "/venue/bookings/new",
    binding: "menu_bound",
    menuRouteKey: "/venue/bookings/new",
    requiresTenantContext: true,
  },
  {
    pattern: "/venue/bookings/[reservationId]",
    binding: "menu_bound",
    menuRouteKey: "/venue/calendar",
    requiresTenantContext: true,
  },
  {
    pattern: "/venue/calendar",
    binding: "menu_bound",
    menuRouteKey: "/venue/calendar",
    requiresTenantContext: true,
  },
  {
    pattern: "/venue/customers",
    binding: "menu_bound",
    menuRouteKey: "/venue/customers",
    requiresTenantContext: true,
  },
  {
    pattern: "/venue/facilities",
    binding: "menu_bound",
    menuRouteKey: "/venue/facilities",
    requiresTenantContext: true,
  },
  {
    pattern: "/venue/money",
    binding: "menu_bound",
    menuRouteKey: "/venue/money",
    requiresTenantContext: true,
  },
  {
    pattern: "/venue/money/payments",
    binding: "menu_bound",
    menuRouteKey: "/venue/money/payments",
    requiresTenantContext: true,
  },
  {
    pattern: "/venue/money/receivables",
    binding: "menu_bound",
    menuRouteKey: "/venue/money/receivables",
    requiresTenantContext: true,
  },
  {
    pattern: "/venue/pricing",
    binding: "menu_bound",
    menuRouteKey: "/venue/pricing",
    requiresTenantContext: true,
  },
  {
    pattern: "/venue/reports",
    binding: "menu_bound",
    menuRouteKey: "/venue/reports",
    requiresTenantContext: true,
  },
  {
    pattern: "/venue/resources",
    binding: "menu_bound",
    menuRouteKey: "/venue/resources",
    requiresTenantContext: true,
  },
  {
    pattern: "/venue/resources/[id]",
    binding: "menu_bound",
    menuRouteKey: "/venue/resources",
    requiresTenantContext: true,
  },
  {
    pattern: "/venue/settings",
    binding: "menu_bound",
    menuRouteKey: "/venue/settings",
    requiresTenantContext: true,
  },
];
