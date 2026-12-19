import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-admin)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { TeamsView } from "@modules/organization-core/teams";

export const Route = createFileRoute("/_modules/organization/teams")({
  component: TeamsPage,
  head: () =>
    routeHead({
      title: "Teams | Organization",
      description: "Manage organizational teams, team leads, and member assignments",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function TeamsPage() {
  return (
    <ModuleErrorBoundary moduleName="teams.title">
      <TeamsView />
    </ModuleErrorBoundary>
  );
}
