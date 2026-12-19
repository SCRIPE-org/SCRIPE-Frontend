import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-party-kernel)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
/**
 * PartyOrganization Page
 *
 * Server component that imports and renders the PartyOrganization list view.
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
