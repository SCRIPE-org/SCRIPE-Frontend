import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { AcademyTrialsView } from "@modules/academy/trials/src/presentation/views/AcademyTrialsView";

export const Route = createFileRoute("/_modules/(academy)/academy/trials")({
  component: TrialsPage,
  head: () =>
    routeHead({
      title: "Academy Trials & Evaluations",
      description:
        "Schedule skill tryouts, record coach evaluations, and make admission decisions.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function TrialsPage() {
  return (
    <ModuleErrorBoundary moduleName="academy.trials">
      <AcademyTrialsView />
    </ModuleErrorBoundary>
  );
}
