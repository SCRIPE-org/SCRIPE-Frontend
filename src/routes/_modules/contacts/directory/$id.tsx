import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import DetailRecordPending from "@/shell/modules/pending/DetailRecordPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { PartyProfileView } from "@modules/contacts/contact/src/presentation/views/PartyProfileView";

export const Route = createFileRoute("/_modules/contacts/directory/$id")({
  component: PartyProfilePage,
  head: () =>
    routeHead({
      title: "Contact Profile | SCRIPE",
      description: "Comprehensive contact identity, channels, roles, and relationships.",
    }),
  pendingComponent: DetailRecordPending,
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
