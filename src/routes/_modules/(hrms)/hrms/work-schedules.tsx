import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-hrms/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { WorkSchedulesView } from "@modules/hrms/schedules";

export const Route = createFileRoute("/_modules/(hrms)/hrms/work-schedules")({
  component: WorkSchedulesPage,
  head: () =>
    routeHead({
      title: "Work Schedules | SCRIPE HRMS",
      description: "Manage working patterns, expected hours, break intervals, and grace rules",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function WorkSchedulesPage() {
  return (
    <ModuleErrorBoundary moduleName="hrms.workSchedules">
      <WorkSchedulesView />
    </ModuleErrorBoundary>
  );
}
