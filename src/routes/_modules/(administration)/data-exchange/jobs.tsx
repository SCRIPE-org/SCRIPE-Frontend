import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/pending/DirectoryPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { JobsExecutionView } from "@modules/data-transfer";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

/**
 * Route handler for /data-exchange/jobs rendering the Jobs Execution View.
 */

export const Route = createFileRoute("/_modules/(administration)/data-exchange/jobs")({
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
    <ModuleErrorBoundary moduleName="userDataTransferJobs.title">
      <JobsExecutionView />
    </ModuleErrorBoundary>
  );
}
