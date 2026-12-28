import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-hrms/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { AttendanceWorkspaceView } from "@modules/hrms/attendance";

export const Route = createFileRoute("/_modules/(hrms)/hrms/attendance")({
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
