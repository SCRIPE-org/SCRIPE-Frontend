import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { AttendanceRegisterView } from "@modules/academy/attendance/src/presentation/views/AttendanceRegisterView";

export const Route = createFileRoute("/_modules/(academy)/academy/attendance/$sessionId")({
  component: AttendanceRegisterPage,
  head: () => routeHead({ title: "Academy Attendance Register" }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function AttendanceRegisterPage() {
  const params = Route.useParams();
  const { sessionId } = params;
  return (
    <ModuleErrorBoundary moduleName="academy.attendance.register">
      <AttendanceRegisterView sessionId={sessionId} />
    </ModuleErrorBoundary>
  );
}
