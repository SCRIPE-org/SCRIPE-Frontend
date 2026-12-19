import type { Metadata } from "@core/routing/metadata";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { AttendanceRegisterView } from "@modules/academy/attendance/src/presentation/views/AttendanceRegisterView";

export const metadata: Metadata = { title: "Academy Attendance Register" };

export default function AttendanceRegisterPage({
  params,
}: {
  params: { sessionId: string };
}) {
  const { sessionId } = params;
  return (
    <ModuleErrorBoundary moduleName="academy.attendance.register">
      <AttendanceRegisterView sessionId={sessionId} />
    </ModuleErrorBoundary>
  );
}
