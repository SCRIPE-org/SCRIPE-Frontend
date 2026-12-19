import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { AttendanceQueueView } from "@modules/academy/attendance/src/presentation/views/AttendanceQueueView";

export const Route = createFileRoute("/_modules/academy/attendance/")({
  component: AttendancePage,
  head: () => routeHead({ title: "Academy Attendance" }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function AttendancePage() {
  return (
    <ModuleErrorBoundary moduleName="academy.attendance">
      <AttendanceQueueView />
    </ModuleErrorBoundary>
  );
}
