import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-party-kernel/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
/**
 * PartyPerson Page
 *
 * TanStack route that imports and renders the PartyPerson list view.
 */
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { PartyPersonListView } from "@modules/party-kernel/party-person/src/presentation/views/PartyPersonListView";

export const Route = createFileRoute("/_modules/party-kernel/party-people")({
  component: PartyPeoplePage,
  head: () =>
    routeHead({
      title: "Party People",
      description: "Manage Party People",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function PartyPeoplePage() {
  return (
    <ModuleErrorBoundary moduleName="partyPerson.title">
      <PartyPersonListView />
    </ModuleErrorBoundary>
  );
}
