import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { AcademyAthletesView } from "@modules/academy/athletes/src/presentation/views/AcademyAthletesView";

export const Route = createFileRoute("/_modules/(academy)/academy/athletes")({
  component: AthletesPage,
  head: () =>
    routeHead({
      title: "Academy Athletes & Families",
      description:
        "Governed child & adult athlete intake, sibling linking, and youth safeguarding.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function AthletesPage() {
  return (
    <ModuleErrorBoundary moduleName="academy.athletes">
      <AcademyAthletesView />
    </ModuleErrorBoundary>
  );
}
