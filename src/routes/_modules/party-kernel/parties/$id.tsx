import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-party-kernel/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { PartyProfileView } from "@modules/party-kernel/party/src/presentation/views/PartyProfileView";

export const Route = createFileRoute("/_modules/party-kernel/parties/$id")({
  component: PartyProfilePage,
  head: () =>
    routeHead({
      title: "Party Profile | SCRIPE",
      description: "Comprehensive party identity, contacts, roles, and relationships.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function PartyProfilePage() {
  const params = Route.useParams();
  const { id } = params;

  return (
    <ModuleErrorBoundary moduleName="party.profile.title">
      <PartyProfileView partyId={id} />
    </ModuleErrorBoundary>
  );
}
