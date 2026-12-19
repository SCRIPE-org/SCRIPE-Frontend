import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-hrms)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { AttendanceWorkspaceView } from "@modules/hrms/attendance";

export const Route = createFileRoute("/_modules/hrms/attendance")({
  component: AttendancePage,
  head: () =>
    routeHead({
      title: "Attendance & Time Capture | SCRIPE HRMS",
      description: "Operational punch logs, schedule enforcement, and CSV batch processing",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function AttendancePage() {
  return (
    <ModuleErrorBoundary moduleName="hrms.attendance">
      <AttendanceWorkspaceView />
    </ModuleErrorBoundary>
  );
}
