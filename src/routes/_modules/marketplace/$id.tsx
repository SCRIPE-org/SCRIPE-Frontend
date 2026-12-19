import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-marketplace)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { AppDetailView } from "@modules/marketplace";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

/**
 * Route: /marketplace/[id]
 *
 * App Detail page — loads AppDetailView which renders:
 *  - Screenshot carousel
 *  - Pricing card
 *  - Reviews tab with moderation
 *  - Admin actions (publish/unpublish/feature)
 *
 * Phase 5.1: App Detail Page UX polish.
 */

export const Route = createFileRoute("/_modules/marketplace/$id")({
  component: AppDetailPage,
  head: () =>
    routeHead({
      title: "App Detail | Marketplace",
      description: "View details, screenshots, pricing, and reviews for a marketplace app listing.",
    }),
  pendingComponent: Loading,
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
