import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-crm)/crm/activities/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { ActivitiesExecutionDeskView } from "@modules/crm";

export const Route = createFileRoute("/_modules/crm/activities")({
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
