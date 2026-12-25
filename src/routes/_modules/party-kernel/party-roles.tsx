import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-party-kernel/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
/**
 * PartyRole Page
 *
 * TanStack route that imports and renders the PartyRole list view.
 */
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { ContactRoleListView } from "@modules/contacts/contact-role/src/presentation/views/ContactRoleListView";

export const Route = createFileRoute("/_modules/party-kernel/party-roles")({
  component: PartyRolesPage,
  head: () =>
    routeHead({
      title: "Contact Roles",
      description: "Manage Contact Roles",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function PartyRolesPage() {
  return (
    <ModuleErrorBoundary moduleName="contactRole.title">
      <ContactRoleListView />
    </ModuleErrorBoundary>
  );
}
