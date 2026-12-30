import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { AttendanceQueueView } from "@modules/academy/attendance/src/presentation/views/AttendanceQueueView";

export const Route = createFileRoute("/_modules/(academy)/academy/attendance/")({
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
