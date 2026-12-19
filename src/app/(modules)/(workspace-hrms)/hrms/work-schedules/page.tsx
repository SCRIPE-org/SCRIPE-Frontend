import type { Metadata } from "@core/routing/metadata";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { WorkSchedulesView } from "@modules/hrms/schedules";

export const metadata: Metadata = {
  title: "Work Schedules | SCRIPE HRMS",
  description: "Manage working patterns, expected hours, break intervals, and grace rules",
};

export default function WorkSchedulesPage() {
  return (
    <ModuleErrorBoundary moduleName="hrms.workSchedules">
      <WorkSchedulesView />
    </ModuleErrorBoundary>
  );
}
