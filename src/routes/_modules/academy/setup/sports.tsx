import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { AcademySportsSetupView } from "@modules/academy/setup/sports/src/presentation/views/AcademySportsSetupView";

export const Route = createFileRoute("/_modules/academy/setup/sports")({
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
