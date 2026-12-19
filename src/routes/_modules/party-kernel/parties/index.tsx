import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-party-kernel)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
/**
 * Party Page
 *
 * Server component that imports and renders the Party list view.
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
