import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-party-kernel)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
/**
 * PartyRole Page
 *
 * Server component that imports and renders the PartyRole list view.
 */
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { PartyRoleListView } from "@modules/party-kernel/party-role/src/presentation/views/PartyRoleListView";

export const Route = createFileRoute("/_modules/party-kernel/party-roles")({
  component: PartyRolesPage,
  head: () =>
    routeHead({
      title: "Party Roles",
      description: "Manage Party Roles",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function PartyRolesPage() {
  return (
    <ModuleErrorBoundary moduleName="partyRole.title">
      <PartyRoleListView />
    </ModuleErrorBoundary>
  );
}
