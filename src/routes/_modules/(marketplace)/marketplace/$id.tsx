import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import DetailRecordPending from "@/shell/modules/pending/DetailRecordPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { AppDetailView } from "@modules/marketplace";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

/**
 * Route: /marketplace/[id]
 *
 * App Detail page — loads AppDetailView which renders:
 *  - Screenshot carousel
 *  - Pricing card
 *  - Reviews tab with moderation
 *  - User actions (publish/unpublish/feature)
 *
 * Phase 5.1: App Detail Page UX polish.
 */

export const Route = createFileRoute("/_modules/(marketplace)/marketplace/$id")({
  component: AppDetailPage,
  head: () =>
    routeHead({
      title: "App Detail | Marketplace",
      description: "View details, screenshots, pricing, and reviews for a marketplace app listing.",
    }),
  pendingComponent: DetailRecordPending,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function AppDetailPage() {
  const { id } = Route.useParams();
  return (
    <ModuleErrorBoundary moduleName="marketplace.detailTitle">
      <AppDetailView id={id} />
    </ModuleErrorBoundary>
  );
}
