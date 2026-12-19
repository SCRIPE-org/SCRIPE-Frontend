import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { AcademyTrialsView } from "@modules/academy/trials/src/presentation/views/AcademyTrialsView";

export const Route = createFileRoute("/_modules/academy/trials")({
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
