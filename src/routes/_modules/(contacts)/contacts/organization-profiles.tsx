import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-contacts/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
/**
 * ContactOrganization Page
 *
 * TanStack route that imports and renders the ContactOrganization list view.
 */
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { OrganizationProfileListView } from "@modules/contacts/organization-profile/src/presentation/views/OrganizationProfileListView";

export const Route = createFileRoute("/_modules/(contacts)/contacts/organization-profiles")({
  component: ContactOrganizationsPage,
  head: () =>
    routeHead({
      title: "Organization Profiles",
      description: "Manage Organization Profiles",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function ContactOrganizationsPage() {
  return (
    <ModuleErrorBoundary moduleName="organizationProfile.title">
      <OrganizationProfileListView />
    </ModuleErrorBoundary>
  );
}
