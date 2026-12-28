import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-crm/crm/pipelines/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { PipelineManagementView } from "@modules/crm/workflows";

export const Route = createFileRoute("/_modules/(crm)/crm/pipelines")({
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
