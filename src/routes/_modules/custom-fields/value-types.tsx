import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-custom-fields)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
/**
 * Value Types Catalog Page -- Wave 5 row 5.4
 *
 * Server component that imports and renders the read-only Value Types
 * catalog view. See ValueTypeCatalogView.tsx for the page-shape reasoning.
 */
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { ValueTypeCatalogView } from "@modules/custom-fields/custom-field";

export const Route = createFileRoute("/_modules/custom-fields/value-types")({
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
