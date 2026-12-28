import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-work-management/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
/**
 * WorkItems Page
 *
 * Route component that renders the WorkItem list view.
 */
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { WorkItemListView } from "@modules/work-management/work-item/src/presentation/views/WorkItemListView";

export const Route = createFileRoute("/_modules/(work-management)/work-items")({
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
