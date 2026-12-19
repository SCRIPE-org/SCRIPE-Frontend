import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-crm)/crm/opportunities/[id]/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { OpportunityDetailView } from "@modules/crm/opportunities";

export const Route = createFileRoute("/_modules/crm/opportunities/$id")({
  component: CrmOpportunityDetailPage,
  head: () =>
    routeHead({
      title: "Opportunity Details | SCRIPE CRM",
      description:
        "View and manage CRM Opportunity lifecycle, stage history, and commercial closure.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function CrmOpportunityDetailPage() {
  const params = Route.useParams();
  const { id } = params;

  return (
    <ModuleErrorBoundary moduleName="crmOpportunities.detail.dealDetails">
      <OpportunityDetailView opportunityId={id} />
    </ModuleErrorBoundary>
  );
}
