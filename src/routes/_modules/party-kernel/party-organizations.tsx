import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-party-kernel/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
/**
 * PartyOrganization Page
 *
 * TanStack route that imports and renders the PartyOrganization list view.
 */
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { PartyOrganizationListView } from "@modules/party-kernel/party-organization/src/presentation/views/PartyOrganizationListView";

export const Route = createFileRoute("/_modules/party-kernel/party-organizations")({
  component: PartyOrganizationsPage,
  head: () =>
    routeHead({
      title: "Party Organizations",
      description: "Manage Party Organizations",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function PartyOrganizationsPage() {
  return (
    <ModuleErrorBoundary moduleName="partyOrganization.title">
      <PartyOrganizationListView />
    </ModuleErrorBoundary>
  );
}
