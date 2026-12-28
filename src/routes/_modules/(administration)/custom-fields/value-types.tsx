import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-administration/custom-fields/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
/**
 * Value Types Catalog Page -- Wave 5 row 5.4
 *
 * TanStack route that imports and renders the read-only Value Types
 * catalog view. See ValueTypeCatalogView.tsx for the page-shape reasoning.
 */
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { ValueTypeCatalogView } from "@modules/custom-fields/custom-field";

export const Route = createFileRoute("/_modules/(administration)/custom-fields/value-types")({
  component: ValueTypesCatalogPage,
  head: () =>
    routeHead({
      title: "Value Types",
      description: "Browse the value types available for custom fields",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function ValueTypesCatalogPage() {
  return (
    <ModuleErrorBoundary moduleName="customField.title">
      <ValueTypeCatalogView />
    </ModuleErrorBoundary>
  );
}
