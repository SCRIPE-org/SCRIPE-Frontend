import type { Metadata } from "@core/routing/metadata";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { CatalogPricingOverviewView } from "@modules/catalog-pricing";

export const metadata: Metadata = {
  title: "Catalog & Pricing | SCRIPE",
  description: "Standalone catalog offerings, branch-scoped pricing, and server-authoritative quotes.",
};

export default function CatalogPricingOverviewPage() {
  return (
    <ModuleErrorBoundary moduleName="catalogPricing.overview.title">
      <CatalogPricingOverviewView />
    </ModuleErrorBoundary>
  );
}
