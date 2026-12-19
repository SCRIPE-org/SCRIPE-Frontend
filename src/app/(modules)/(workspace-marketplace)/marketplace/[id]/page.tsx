import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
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
const AppDetailView = dynamic(() =>
  import("@modules/marketplace").then((m) => ({ default: m.AppDetailView })),
);

export const metadata: Metadata = {
  title: "App Detail | Marketplace",
  description: "View details, screenshots, pricing, and reviews for a marketplace app listing.",
};

interface AppDetailPageProps {
  params: { id: string };
}

export default function AppDetailPage({ params }: AppDetailPageProps) {
  const { id } = params;
  return (
    <ModuleErrorBoundary moduleName="marketplace.detailTitle">
      <AppDetailView id={id} />
    </ModuleErrorBoundary>
  );
}
