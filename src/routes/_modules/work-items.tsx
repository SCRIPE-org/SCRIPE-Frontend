import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-work-management)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
/**
 * WorkItems Page
 *
 * Route component that renders the WorkItem list view.
 */
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { WorkItemListView } from "@modules/work-management/work-item/src/presentation/views/WorkItemListView";

export const Route = createFileRoute("/_modules/work-items")({
  component: WorkItemsPage,
  head: () =>
    routeHead({
      title: "Work Items",
      description: "Manage tasks, follow-ups and assignments",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function WorkItemsPage() {
  return (
    <ModuleErrorBoundary moduleName="workItem.title">
      <WorkItemListView />
    </ModuleErrorBoundary>
  );
}
