import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { AcademyGroupsView } from "@modules/academy/groups/src/presentation/views/AcademyGroupsView";

export const Route = createFileRoute("/_modules/(academy)/academy/groups/")({
  component: GroupsPage,
  head: () =>
    routeHead({
      title: "Academy Training Groups & Rosters",
      description:
        "Operational squad cohort management, coach assignments, and governed group transfers.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function GroupsPage() {
  return (
    <ModuleErrorBoundary moduleName="academy.groups">
      <AcademyGroupsView />
    </ModuleErrorBoundary>
  );
}
