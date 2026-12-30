import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { AcademySportsSetupView } from "@modules/academy/setup/sports/src/presentation/views/AcademySportsSetupView";

export const Route = createFileRoute("/_modules/(academy)/academy/setup/sports")({
  component: AcademySportsSetupPage,
  head: () =>
    routeHead({
      title: "Academy Sports Setup — SCRIPE",
      description: "Activate and manage canonical sports and disciplines for your academy.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function AcademySportsSetupPage() {
  return (
    <ModuleErrorBoundary moduleName="academy.setup.sports">
      <AcademySportsSetupView />
    </ModuleErrorBoundary>
  );
}
