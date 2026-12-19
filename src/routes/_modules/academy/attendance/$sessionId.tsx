import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { AttendanceRegisterView } from "@modules/academy/attendance/src/presentation/views/AttendanceRegisterView";

export const Route = createFileRoute("/_modules/academy/attendance/$sessionId")({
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
