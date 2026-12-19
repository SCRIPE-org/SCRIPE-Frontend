import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { AcademyOverviewView } from "@modules/academy/academy-overview/src/presentation/views/AcademyOverviewView";

export const Route = createFileRoute("/_modules/academy/")({
  component: AcademyPage,
  head: () =>
    routeHead({
      title: "Academy Command Center",
      description:
        "Operational overview, athlete enrollment, and training delivery for SCRIPE Academy.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function AcademyPage() {
  return (
    <ModuleErrorBoundary moduleName="academy.title">
      <AcademyOverviewView />
    </ModuleErrorBoundary>
  );
}
