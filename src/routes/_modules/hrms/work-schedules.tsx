import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-hrms)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { WorkSchedulesView } from "@modules/hrms/schedules";

export const Route = createFileRoute("/_modules/hrms/work-schedules")({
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
