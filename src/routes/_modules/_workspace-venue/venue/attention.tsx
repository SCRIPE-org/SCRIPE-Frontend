import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-venue)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { VenueAttentionView } from "@modules/venue/attention-center/src/presentation/views/VenueAttentionView";

export const Route = createFileRoute("/_modules/_workspace-venue/venue/attention")({
  component: VenueAttentionPage,
  head: () =>
    routeHead({
      title: "Venue Attention Center",
      description: "Truthful operational signals for Venue resources.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function VenueAttentionPage() {
  return (
    <ModuleErrorBoundary moduleName="attention.title">
      <VenueAttentionView />
    </ModuleErrorBoundary>
  );
}
