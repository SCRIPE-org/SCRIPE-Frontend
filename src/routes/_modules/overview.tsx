import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-admin)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { HomeView } from "@modules/home";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/overview")({
  component: OverviewPage,
  head: () =>
    routeHead({
      title: "Overview",
      description: "System overview with quick stats, navigation, and recent activity",
    }),
  pendingComponent: Loading,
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
