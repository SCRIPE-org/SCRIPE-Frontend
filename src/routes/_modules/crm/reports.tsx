import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-crm/crm/reports/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { CrmReportsView } from "@modules/crm/reports";

/**
 * TanStack Router entry point for CRM Pipeline & Funnel Reports.
 */

export const Route = createFileRoute("/_modules/crm/reports")({
  component: CrmReportsPage,
  head: () =>
    routeHead({
      title: "CRM Commercial Reports | SCRIPE",
      description:
        "Pipeline velocity, currency-isolated revenue breakdowns, lead funnel metrics, and executive CSV exports.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function CrmReportsPage() {
  return (
    <ModuleErrorBoundary moduleName="crm.reports.title">
      <CrmReportsView />
    </ModuleErrorBoundary>
  );
}
