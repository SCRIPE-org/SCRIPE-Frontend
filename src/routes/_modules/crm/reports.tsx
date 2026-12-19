import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-crm)/crm/reports/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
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
