import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-hrms/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { ShiftTemplatesView } from "@modules/hrms/schedules";

export const Route = createFileRoute("/_modules/(hrms)/hrms/shift-templates")({
  component: ShiftTemplatesPage,
  head: () =>
    routeHead({
      title: "Shift Templates | SCRIPE HRMS",
      description: "Manage reusable shift templates for rotas and flexible employee scheduling",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function ShiftTemplatesPage() {
  return (
    <ModuleErrorBoundary moduleName="hrms.shiftTemplates">
      <ShiftTemplatesView />
    </ModuleErrorBoundary>
  );
}
