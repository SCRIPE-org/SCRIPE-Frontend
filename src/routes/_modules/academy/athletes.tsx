import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { AcademyAthletesView } from "@modules/academy/athletes/src/presentation/views/AcademyAthletesView";

export const Route = createFileRoute("/_modules/academy/athletes")({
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
