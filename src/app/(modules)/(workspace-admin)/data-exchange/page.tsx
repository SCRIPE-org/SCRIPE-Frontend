import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const EntitiesCatalogView = dynamic(() =>
  import("@modules/data-transfer").then((m) => ({ default: m.EntitiesCatalogView })),
);

export const metadata: Metadata = {
  title: "SCRIPE Data Exchange Entities Catalog",
  description: "Enterprise data exchange entity catalog, template generation, and quota management",
};

/**
 * Route handler for /data-exchange rendering the Entities Catalog View.
 */
export default function DataExchangeEntitiesPage() {
  return (
    <ModuleErrorBoundary moduleName="dataTransferEntities.title">
      <EntitiesCatalogView />
    </ModuleErrorBoundary>
  );
}
