import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-admin)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { JobsExecutionView } from "@modules/data-transfer";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

/**
 * Route handler for /data-exchange/jobs rendering the Jobs Execution View.
 */

export const Route = createFileRoute("/_modules/data-exchange/jobs")({
  component: DataExchangeJobsPage,
  head: () =>
    routeHead({
      title: "SCRIPE Data Transfer Jobs & Executions",
      description:
        "Real-time monitoring and artifact management for background data transfer executions",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function DataExchangeJobsPage() {
  return (
    <ModuleErrorBoundary moduleName="adminDataTransferJobs.title">
      <JobsExecutionView />
    </ModuleErrorBoundary>
  );
}
