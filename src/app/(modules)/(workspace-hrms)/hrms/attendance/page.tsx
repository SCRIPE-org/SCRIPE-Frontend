import { Metadata } from "next";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { AttendanceWorkspaceView } from "@modules/hrms/attendance";

export const metadata: Metadata = {
  title: "Attendance & Time Capture | SCRIPE HRMS",
  description: "Operational punch logs, schedule enforcement, and CSV batch processing",
};

export default function AttendancePage() {
  return (
    <ModuleErrorBoundary moduleName="hrms.attendance">
      <AttendanceWorkspaceView />
    </ModuleErrorBoundary>
  );
}
