import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-administration/custom-fields/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
/**
 * Entity Types Registry Page -- Wave 5 row 5.5
 *
 * Route component that renders the read-only Entity Types registry over the
 * existing GET /api/v1/custom-fields/entity-types endpoint. See
 * EntityTypeCatalogView.tsx for the page-shape reasoning.
 */
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { EntityTypeCatalogView } from "@modules/custom-fields/custom-field";

export const Route = createFileRoute("/_modules/(administration)/custom-fields/entity-types")({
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
