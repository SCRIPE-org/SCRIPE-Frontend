import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-party-kernel)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
/**
 * PartyRelationship Page
 *
 * Server component that imports and renders the PartyRelationship list view.
 */
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { PartyRelationshipListView } from "@modules/party-kernel/party-relationship/src/presentation/views/PartyRelationshipListView";

export const Route = createFileRoute("/_modules/party-kernel/party-relationships")({
  component: PartyRelationshipsPage,
  head: () =>
    routeHead({
      title: "Party Relationships",
      description: "Manage Party Relationships",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function PartyRelationshipsPage() {
  return (
    <ModuleErrorBoundary moduleName="partyRelationship.title">
      <PartyRelationshipListView />
    </ModuleErrorBoundary>
  );
}
