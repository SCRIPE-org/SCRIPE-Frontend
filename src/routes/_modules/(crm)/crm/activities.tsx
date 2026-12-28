import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-crm/crm/activities/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { ActivitiesExecutionDeskView } from "@modules/crm";

export const Route = createFileRoute("/_modules/(crm)/crm/activities")({
  component: CrmActivitiesPage,
  head: () =>
    routeHead({
      title: "Sales Activities & Execution Desk | SCRIPE CRM",
      description:
        "Daily commercial activities, meeting notes, call logs, and WorkManagement task dispatch.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function CrmActivitiesPage() {
  return (
    <ModuleErrorBoundary moduleName="crmActivities.title">
      <ActivitiesExecutionDeskView />
    </ModuleErrorBoundary>
  );
}
