import { Metadata } from "next";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { ShiftTemplatesView } from "@modules/hrms/schedules";

export const metadata: Metadata = {
  title: "Shift Templates | SCRIPE HRMS",
  description: "Manage reusable shift templates for rotas and flexible employee scheduling",
};

export default function ShiftTemplatesPage() {
  return (
    <ModuleErrorBoundary moduleName="hrms.shiftTemplates">
      <ShiftTemplatesView />
    </ModuleErrorBoundary>
  );
}
