import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import DashboardOverviewPending from "@/shell/modules/pending/DashboardOverviewPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { AcademyOverviewView } from "@modules/academy/academy-overview/src/presentation/views/AcademyOverviewView";

export const Route = createFileRoute("/_modules/(academy)/academy/")({
  component: AcademyPage,
  head: () =>
    routeHead({
      title: "Academy Command Center",
      description:
        "Operational overview, athlete enrollment, and training delivery for SCRIPE Academy.",
    }),
  pendingComponent: DashboardOverviewPending,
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
