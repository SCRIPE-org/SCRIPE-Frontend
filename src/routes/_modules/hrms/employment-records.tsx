import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-hrms)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
/**
 * EmploymentRecord Page
 *
 * Server component that imports and renders the EmploymentRecord list view.
 */
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { EmploymentRecordListView } from "@modules/hrms/employment-record/src/presentation/views/EmploymentRecordListView";

export const Route = createFileRoute("/_modules/hrms/employment-records")({
  component: EmploymentRecordsPage,
  head: () =>
    routeHead({
      title: "Employment Records",
      description: "Manage Employment Records",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function EmploymentRecordsPage() {
  return (
    <ModuleErrorBoundary moduleName="employmentRecord.title">
      <EmploymentRecordListView />
    </ModuleErrorBoundary>
  );
}
