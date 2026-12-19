import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-marketplace)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { SubmissionsView } from "@modules/marketplace";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/marketplace/submissions")({
  component: MarketplaceSubmissionsPage,
  head: () =>
    routeHead({
      title: "Submissions | Marketplace",
      description: "Review and approve app submissions from developers.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function MarketplaceSubmissionsPage() {
  return (
    <ModuleErrorBoundary moduleName="marketplace.submissionsTitle">
      <SubmissionsView />
    </ModuleErrorBoundary>
  );
}
