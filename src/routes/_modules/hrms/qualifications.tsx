import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-hrms)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
/**
 * Qualification Page
 *
 * Server component that imports and renders the Qualification list view.
 */
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { QualificationListView } from "@modules/hrms/qualification/src/presentation/views/QualificationListView";

export const Route = createFileRoute("/_modules/hrms/qualifications")({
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
