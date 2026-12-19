import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-party-kernel/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
/**
 * Party Page
 *
 * TanStack route that imports and renders the Party list view.
 */
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { PartyListView } from "@modules/party-kernel/party/src/presentation/views/PartyListView";

export const Route = createFileRoute("/_modules/party-kernel/parties/")({
  component: PartiesPage,
  head: () =>
    routeHead({
      title: "Parties",
      description: "Manage Parties",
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
