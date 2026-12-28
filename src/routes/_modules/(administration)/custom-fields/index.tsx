import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-administration/custom-fields/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
/**
 * CustomFields Page
 *
 * TanStack route that imports and renders the CustomField list view.
 */
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { CustomFieldListView } from "@modules/custom-fields/custom-field";

export const Route = createFileRoute("/_modules/(administration)/custom-fields/")({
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
