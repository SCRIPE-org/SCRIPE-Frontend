import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-party-kernel)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
/**
 * PartyPerson Page
 *
 * Server component that imports and renders the PartyPerson list view.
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
