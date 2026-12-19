import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const ReviewsView = dynamic(() =>
  import("@modules/marketplace").then((m) => ({ default: m.ReviewsView })),
);

export const metadata: Metadata = {
  title: "Reviews | Marketplace",
  description: "Moderate app reviews submitted by tenants.",
};

export default function MarketplaceReviewsPage() {
  return (
    <ModuleErrorBoundary moduleName="marketplace.reviewsTitle">
      <ReviewsView />
    </ModuleErrorBoundary>
  );
}
