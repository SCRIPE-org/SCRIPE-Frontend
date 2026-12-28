import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import DashboardOverviewPending from "@/shell/modules/pending/DashboardOverviewPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { VenueAttentionView } from "@modules/venue/attention-center/src/presentation/views/VenueAttentionView";

export const Route = createFileRoute("/_modules/(venue)/_workspace-venue/venue/attention")({
  component: VenueAttentionPage,
  head: () =>
    routeHead({
      title: "Venue Attention Center",
      description: "Truthful operational signals for Venue resources.",
    }),
  pendingComponent: DashboardOverviewPending,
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
