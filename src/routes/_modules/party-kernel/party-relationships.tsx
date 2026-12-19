import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-party-kernel/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
/**
 * PartyRelationship Page
 *
 * TanStack route that imports and renders the PartyRelationship list view.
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
