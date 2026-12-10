import type { Metadata } from "next";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { CatalogOfferingsView } from "@modules/catalog-pricing";

export const metadata: Metadata = {
  title: "Catalog Offerings | SCRIPE",
  description: "Create and publish tenant or operationally scoped commercial offerings.",
};

export default function CatalogOfferingsPage() {
  return (
    <ModuleErrorBoundary moduleName="catalogPricing.offerings.title">
      <CatalogOfferingsView />
    </ModuleErrorBoundary>
  );
}
