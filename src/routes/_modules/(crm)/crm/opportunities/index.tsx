import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-crm/crm/opportunities/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { OpportunitiesView } from "@modules/crm/opportunities";

export const Route = createFileRoute("/_modules/(crm)/crm/opportunities/")({
  component: CrmOpportunitiesPage,
  head: () =>
    routeHead({
      title: "CRM Opportunities | SCRIPE",
      description:
        "Enterprise sports operations CRM opportunities, pipeline stages, and commercial deals.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function CrmOpportunitiesPage() {
  return (
    <ModuleErrorBoundary moduleName="crmOpportunities.title">
      <OpportunitiesView />
    </ModuleErrorBoundary>
  );
}
