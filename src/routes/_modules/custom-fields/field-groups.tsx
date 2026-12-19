import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-custom-fields)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
/**
 * Field Groups Page -- Wave 5 row 5.2
 *
 * Route component that renders the Field Groups admin screen. A plain route,
 * not a dialog opened from the definitions list -- see FieldGroupListView.tsx
 * for the container reasoning.
 */
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { FieldGroupListView } from "@modules/custom-fields/field-group";

export const Route = createFileRoute("/_modules/custom-fields/field-groups")({
  component: FieldGroupsPage,
  head: () =>
    routeHead({
      title: "Field Groups",
      description: "Manage custom field groups and their display order",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function FieldGroupsPage() {
  return (
    <ModuleErrorBoundary moduleName="fieldGroup.title">
      <FieldGroupListView />
    </ModuleErrorBoundary>
  );
}
