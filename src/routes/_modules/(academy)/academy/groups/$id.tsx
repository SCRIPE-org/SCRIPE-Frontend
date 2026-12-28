import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { TrainingGroupDetailView } from "@modules/academy/groups/src/presentation/views/TrainingGroupDetailView";

export const Route = createFileRoute("/_modules/(academy)/academy/groups/$id")({
  component: GroupDetailPage,
  head: () =>
    routeHead({
      title: "Academy Training Group Details & Rosters",
      description:
        "Operational squad cohort management, coach assignments, and governed group transfers.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function GroupDetailPage() {
  const params = Route.useParams();
  const { id } = params;
  return (
    <ModuleErrorBoundary moduleName="academy.groups.detail">
      <TrainingGroupDetailView groupId={id} />
    </ModuleErrorBoundary>
  );
}
