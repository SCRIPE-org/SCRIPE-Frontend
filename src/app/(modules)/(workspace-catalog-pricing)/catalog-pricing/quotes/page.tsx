import type { Metadata } from "next";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { CatalogPriceQuotesView } from "@modules/catalog-pricing";

export const metadata: Metadata = {
  title: "Price Quotes | SCRIPE",
  description: "Calculate, inspect, and override server-authoritative commercial price quotes.",
};

export default function CatalogPriceQuotesPage() {
  return (
    <ModuleErrorBoundary moduleName="catalogPricing.quotes.title">
      <CatalogPriceQuotesView />
    </ModuleErrorBoundary>
  );
}
