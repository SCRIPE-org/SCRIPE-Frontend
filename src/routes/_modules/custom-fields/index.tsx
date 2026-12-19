import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-custom-fields)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
/**
 * CustomFields Page
 *
 * Server component that imports and renders the CustomField list view.
 */
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { CustomFieldListView } from "@modules/custom-fields/custom-field";

export const Route = createFileRoute("/_modules/custom-fields/")({
  component: CustomFieldsPage,
  head: () =>
    routeHead({
      title: "Custom Fields",
      description: "Manage custom field definitions",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function CustomFieldsPage() {
  return (
    <ModuleErrorBoundary moduleName="customField.title">
      <CustomFieldListView />
    </ModuleErrorBoundary>
  );
}
