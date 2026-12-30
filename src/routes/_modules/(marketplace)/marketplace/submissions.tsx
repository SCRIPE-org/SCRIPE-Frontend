import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-marketplace/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { SubmissionsView } from "@modules/marketplace";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(marketplace)/marketplace/submissions")({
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
