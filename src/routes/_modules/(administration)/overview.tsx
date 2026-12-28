import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import DashboardOverviewPending from "@/shell/modules/pending/DashboardOverviewPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { HomeView } from "@modules/home";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(administration)/overview")({
  component: OverviewPage,
  head: () =>
    routeHead({
      title: "Overview",
      description: "System overview with quick stats, navigation, and recent activity",
    }),
  pendingComponent: DashboardOverviewPending,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function OverviewPage() {
  return (
    <ModuleErrorBoundary moduleName="workspaceHub.title">
      <HomeView />
    </ModuleErrorBoundary>
  );
}
