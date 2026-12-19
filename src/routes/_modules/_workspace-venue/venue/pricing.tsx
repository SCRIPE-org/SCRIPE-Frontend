import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-venue)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { ResourcePricingView } from "@modules/venue/commercial/src/presentation/views/ResourcePricingView";

export const Route = createFileRoute("/_modules/_workspace-venue/venue/pricing")({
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
