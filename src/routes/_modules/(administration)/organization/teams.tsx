import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/pending/DirectoryPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { TeamsView } from "@modules/organization-core/teams";

export const Route = createFileRoute("/_modules/(administration)/organization/teams")({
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
