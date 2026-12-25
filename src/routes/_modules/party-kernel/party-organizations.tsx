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
import { OrganizationProfileListView } from "@modules/contacts/organization-profile/src/presentation/views/OrganizationProfileListView";

export const Route = createFileRoute("/_modules/party-kernel/party-organizations")({
  component: PartyOrganizationsPage,
  head: () =>
    routeHead({
      title: "Organization Profiles",
      description: "Manage Organization Profiles",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function PartyOrganizationsPage() {
  return (
    <ModuleErrorBoundary moduleName="organizationProfile.title">
      <OrganizationProfileListView />
    </ModuleErrorBoundary>
  );
}
