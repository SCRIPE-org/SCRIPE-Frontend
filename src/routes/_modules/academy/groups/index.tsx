import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { AcademyGroupsView } from "@modules/academy/groups/src/presentation/views/AcademyGroupsView";

export const Route = createFileRoute("/_modules/academy/groups/")({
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
