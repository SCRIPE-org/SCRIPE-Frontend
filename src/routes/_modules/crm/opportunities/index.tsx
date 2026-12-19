import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-crm)/crm/opportunities/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { OpportunitiesView } from "@modules/crm/opportunities";

export const Route = createFileRoute("/_modules/crm/opportunities/")({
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
