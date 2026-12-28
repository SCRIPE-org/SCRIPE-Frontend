import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-hrms/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
/**
 * EmploymentRecord Page
 *
 * TanStack route that imports and renders the EmploymentRecord list view.
 */
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { EmploymentRecordListView } from "@modules/hrms/employment-record/src/presentation/views/EmploymentRecordListView";

export const Route = createFileRoute("/_modules/(hrms)/hrms/employment-records")({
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
