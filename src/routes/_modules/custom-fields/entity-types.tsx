import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-custom-fields)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
/**
 * Entity Types Registry Page -- Wave 5 row 5.5
 *
 * Route component that renders the read-only Entity Types registry over the
 * existing GET /api/v1/custom-fields/entity-types endpoint. See
 * EntityTypeCatalogView.tsx for the page-shape reasoning.
 */
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { EntityTypeCatalogView } from "@modules/custom-fields/custom-field";

export const Route = createFileRoute("/_modules/custom-fields/entity-types")({
  component: EntityTypesRegistryPage,
  head: () =>
    routeHead({
      title: "Entity Types",
      description: "Browse the entity types custom fields can be defined against",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function EntityTypesRegistryPage() {
  return (
    <ModuleErrorBoundary moduleName="customField.title">
      <EntityTypeCatalogView />
    </ModuleErrorBoundary>
  );
}
