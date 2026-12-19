"use client";

import Link from "@core/routing/link";
import { usePathname } from "@core/routing/navigation";
import { Calculator, LayoutDashboard, Package, Tag } from "lucide-react";
import { cn } from "@core/common/utils";
import { usePermission } from "@core/hooks/use-permission";
import { useNavigationFeatureEnabled } from "@core/navigation";
import { useI18n } from "@core/providers/i18n-provider";
import { CATALOG_PRICING_PERMISSIONS } from "../../../permission-constants";

interface CatalogNavItem {
  id: string;
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  active: boolean;
}

/**
 * Sovereign top sub-navigation for the Catalog & Pricing workspace (`/catalog-pricing/*`).
 * Shows Venue resource-pricing link only when Venue.Enabled is active for the tenant.
 */
export function CatalogPricingNav() {
  const pathname = usePathname() || "/catalog-pricing";
  const { t } = useI18n();
  const canViewCommercials = usePermission(CATALOG_PRICING_PERMISSIONS.VIEW_COMMERCIALS);
  const canCalculateQuotes = usePermission(CATALOG_PRICING_PERMISSIONS.CALCULATE_QUOTE);
  const venueEnabled = useNavigationFeatureEnabled({
    workspaceKey: "venue",
    featureFlag: "Venue.Enabled",
    routePrefixes: ["/venue/resources"],
    fallbackWhenUnloadedAndUnauthenticated: false,
  });

  const items: CatalogNavItem[] = [
    ...(canViewCommercials
      ? [
          {
            id: "overview",
            href: "/catalog-pricing",
            label: t("catalogPricing.nav.overview"),
            icon: LayoutDashboard,
            active: pathname === "/catalog-pricing",
          },
          {
            id: "offerings",
            href: "/catalog-pricing/offerings",
            label: t("catalogPricing.nav.offerings"),
            icon: Package,
            active: pathname.startsWith("/catalog-pricing/offerings"),
          },
        ]
      : []),
    ...(canCalculateQuotes
      ? [
          {
            id: "quotes",
            href: "/catalog-pricing/quotes",
            label: t("catalogPricing.nav.quotes"),
            icon: Calculator,
            active: pathname.startsWith("/catalog-pricing/quotes"),
          },
        ]
      : []),
    ...(venueEnabled && canViewCommercials
      ? [
          {
            id: "venue-pricing",
            href: "/venue/pricing",
            label: t("catalogPricing.nav.resourcePricing"),
            icon: Tag,
            active: pathname.startsWith("/venue/pricing"),
          },
        ]
      : []),
  ];

  if (items.length === 0) return null;

  return (
    <nav
      aria-label={t("catalogPricing.workspaceTitle")}
      className="flex flex-wrap items-center gap-2 border-b border-nx-line pb-3"
    >
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <Link
            key={item.id}
            href={item.href}
            aria-current={item.active ? "page" : undefined}
            className={cn(
              "inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
              item.active
                ? "bg-nx-accent-fill text-nx-on-fill shadow-sm"
                : "border border-nx-line bg-nx-surface-subtle text-nx-ink-2 hover:bg-nx-raised hover:text-nx-ink",
            )}
          >
            <Icon aria-hidden="true" className="size-4" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
