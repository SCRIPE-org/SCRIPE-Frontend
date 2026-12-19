import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-crm)/crm/pipelines/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { PipelineManagementView } from "@modules/crm/workflows";

export const Route = createFileRoute("/_modules/crm/pipelines")({
  component: CrmPipelinesPage,
  head: () =>
    routeHead({
      title: "CRM Pipeline & Stage Gates | SCRIPE",
      description:
        "Configure commercial pipeline stages, win probabilities, transition gates, and required fields.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function CrmPipelinesPage() {
  return (
    <ModuleErrorBoundary moduleName="crmWorkflows.title">
      <PipelineManagementView />
    </ModuleErrorBoundary>
  );
}
