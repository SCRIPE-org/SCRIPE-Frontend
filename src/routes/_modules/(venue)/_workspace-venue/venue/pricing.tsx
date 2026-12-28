import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-venue/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { ResourcePricingView } from "@modules/venue/commercial/src/presentation/views/ResourcePricingView";

export const Route = createFileRoute("/_modules/(venue)/_workspace-venue/venue/pricing")({
  component: VenuePricingPage,
  head: () =>
    routeHead({
      title: "Venue Resource Pricing",
      description: "Configure authoritative rental pricing for venue resources.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function VenuePricingPage() {
  return (
    <ModuleErrorBoundary moduleName="pricing.title">
      <ResourcePricingView />
    </ModuleErrorBoundary>
  );
}
