import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-marketplace)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ReviewsView } from "@modules/marketplace";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/marketplace/reviews")({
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
