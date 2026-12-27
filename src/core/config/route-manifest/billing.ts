import type { AppRouteManifestEntry } from "./types.ts";

export const billingRoutes: readonly AppRouteManifestEntry[] = [
  // Billing, Payments & Entitlements
  {
    pattern: "/entitlements/analytics",
    binding: "menu_bound",
    menuRouteKey: "/entitlements/analytics",
  },
  {
    pattern: "/entitlements/billing-hub",
    binding: "menu_bound",
    menuRouteKey: "/entitlements/billing-hub",
  },
  {
    pattern: "/entitlements/commission-invoices",
    binding: "menu_bound",
    menuRouteKey: "/entitlements/commission-invoices",
  },
  {
    pattern: "/entitlements/commission-ledger",
    binding: "menu_bound",
    menuRouteKey: "/entitlements/commission-ledger",
  },
  {
    pattern: "/entitlements/commissions",
    binding: "menu_bound",
    menuRouteKey: "/entitlements/commissions",
  },
  {
    pattern: "/entitlements/edition-categories",
    binding: "menu_bound",
    menuRouteKey: "/entitlements/edition-categories",
  },
  {
    pattern: "/entitlements/editions",
    binding: "menu_bound",
    menuRouteKey: "/entitlements/editions",
  },
  {
    pattern: "/entitlements/editions/compare",
    binding: "menu_bound",
    menuRouteKey: "/entitlements/editions",
  },
  {
    pattern: "/entitlements/editions/create",
    binding: "menu_bound",
    menuRouteKey: "/entitlements/editions",
  },
  {
    pattern: "/entitlements/editions/[id]",
    binding: "menu_bound",
    menuRouteKey: "/entitlements/editions",
  },
  {
    pattern: "/entitlements/editions/[id]/edit",
    binding: "menu_bound",
    menuRouteKey: "/entitlements/editions",
  },
  {
    pattern: "/entitlements/editions/[id]/overview",
    binding: "menu_bound",
    menuRouteKey: "/entitlements/editions",
  },
  {
    pattern: "/entitlements/features",
    binding: "menu_bound",
    menuRouteKey: "/entitlements/features",
  },
  {
    pattern: "/entitlements/invoices",
    binding: "menu_bound",
    menuRouteKey: "/entitlements/invoices",
  },
  {
    pattern: "/entitlements/onboarding/questions",
    binding: "menu_bound",
    menuRouteKey: "/entitlements/onboarding/questions",
  },
  {
    pattern: "/entitlements/onboarding/rules",
    binding: "menu_bound",
    menuRouteKey: "/entitlements/onboarding/rules",
  },
  {
    pattern: "/entitlements/overrides/[tenantId]",
    binding: "menu_bound",
    menuRouteKey: "/tenants",
  },
  {
    pattern: "/entitlements/payouts",
    binding: "menu_bound",
    menuRouteKey: "/entitlements/payouts",
    requiresTenantContext: true,
  },
  {
    pattern: "/entitlements/platform-stripe",
    binding: "menu_bound",
    menuRouteKey: "/entitlements/platform-stripe",
  },
  {
    pattern: "/entitlements/signup-content",
    binding: "menu_bound",
    menuRouteKey: "/entitlements/onboarding/questions",
  },
  {
    pattern: "/entitlements/subscriptions/[tenantId]",
    binding: "menu_bound",
    menuRouteKey: "/tenants",
  },
  {
    pattern: "/entitlements/tenant-feature-definitions",
    binding: "menu_bound",
    menuRouteKey: "/entitlements/tenant-feature-definitions",
    requiresTenantContext: true,
  },
  {
    pattern: "/entitlements/tenant-feature-definitions/create",
    binding: "menu_bound",
    menuRouteKey: "/entitlements/tenant-feature-definitions",
    requiresTenantContext: true,
  },
  {
    pattern: "/entitlements/tenant-feature-definitions/[id]",
    binding: "menu_bound",
    menuRouteKey: "/entitlements/tenant-feature-definitions",
    requiresTenantContext: true,
  },
  {
    pattern: "/entitlements/tenant-feature-definitions/[id]/edit",
    binding: "menu_bound",
    menuRouteKey: "/entitlements/tenant-feature-definitions",
    requiresTenantContext: true,
  },
  {
    pattern: "/entitlements/tenant-plans",
    binding: "menu_bound",
    menuRouteKey: "/entitlements/tenant-plans",
    requiresTenantContext: true,
  },
  {
    pattern: "/entitlements/tenant-plans/compare",
    binding: "menu_bound",
    menuRouteKey: "/entitlements/tenant-plans",
    requiresTenantContext: true,
  },
  {
    pattern: "/entitlements/tenant-plans/create",
    binding: "menu_bound",
    menuRouteKey: "/entitlements/tenant-plans",
    requiresTenantContext: true,
  },
  {
    pattern: "/entitlements/tenant-plans/[id]",
    binding: "menu_bound",
    menuRouteKey: "/entitlements/tenant-plans",
    requiresTenantContext: true,
  },
  {
    pattern: "/entitlements/tenant-plans/[id]/edit",
    binding: "menu_bound",
    menuRouteKey: "/entitlements/tenant-plans",
    requiresTenantContext: true,
  },
  {
    pattern: "/entitlements/customer-account-subscriptions",
    binding: "menu_bound",
    menuRouteKey: "/entitlements/customer-account-subscriptions",
    requiresTenantContext: true,
  },
  {
    pattern: "/my-payment-methods",
    binding: "menu_bound",
    menuRouteKey: "/my-payment-methods",
    requiresTenantContext: true,
  },
  {
    pattern: "/my-stripe-account",
    binding: "menu_bound",
    menuRouteKey: "/my-stripe-account",
    requiresTenantContext: true,
  },
  { pattern: "/payment-gateways", binding: "menu_bound", menuRouteKey: "/payment-gateways" },
];
