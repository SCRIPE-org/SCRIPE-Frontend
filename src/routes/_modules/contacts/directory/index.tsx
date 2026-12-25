import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-contacts/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
/**
 * Party Page
 *
 * TanStack route that imports and renders the Party list view.
 */
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { PartyListView } from "@modules/contacts/contact/src/presentation/views/PartyListView";

export const Route = createFileRoute("/_modules/contacts/directory/")({
  component: PartiesPage,
  head: () =>
    routeHead({
      title: "Contacts Directory",
      description: "Manage people and organizations in the Contacts directory.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function PartiesPage() {
  return (
    <ModuleErrorBoundary moduleName="party.title">
      <PartyListView />
    </ModuleErrorBoundary>
  );
}
