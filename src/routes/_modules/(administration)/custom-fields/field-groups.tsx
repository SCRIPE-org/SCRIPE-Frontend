import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-administration/custom-fields/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
/**
 * Field Groups Page -- Wave 5 row 5.2
 *
 * Route component that renders the Field Groups user screen. A plain route,
 * not a dialog opened from the definitions list -- see FieldGroupListView.tsx
 * for the container reasoning.
 */
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { FieldGroupListView } from "@modules/custom-fields/field-group";

export const Route = createFileRoute("/_modules/(administration)/custom-fields/field-groups")({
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
