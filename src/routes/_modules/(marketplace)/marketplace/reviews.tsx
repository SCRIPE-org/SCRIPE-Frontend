import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-marketplace/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ReviewsView } from "@modules/marketplace";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(marketplace)/marketplace/reviews")({
  component: MarketplaceReviewsPage,
  head: () =>
    routeHead({
      title: "Reviews | Marketplace",
      description: "Moderate app reviews submitted by tenants.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function MarketplaceReviewsPage() {
  return (
    <ModuleErrorBoundary moduleName="marketplace.reviewsTitle">
      <ReviewsView />
    </ModuleErrorBoundary>
  );
}
