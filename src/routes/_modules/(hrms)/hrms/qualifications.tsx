import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-hrms/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
/**
 * Qualification Page
 *
 * TanStack route that imports and renders the Qualification list view.
 */
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { QualificationListView } from "@modules/hrms/qualification/src/presentation/views/QualificationListView";

export const Route = createFileRoute("/_modules/(hrms)/hrms/qualifications")({
  component: QualificationsPage,
  head: () =>
    routeHead({
      title: "Qualifications",
      description: "Manage Qualifications",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function QualificationsPage() {
  return (
    <ModuleErrorBoundary moduleName="qualification.title">
      <QualificationListView />
    </ModuleErrorBoundary>
  );
}
