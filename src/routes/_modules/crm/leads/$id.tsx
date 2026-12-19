import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-crm)/crm/leads/[id]/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { LeadDetailView } from "@modules/crm/leads";

export const Route = createFileRoute("/_modules/crm/leads/$id")({
  component: CrmLeadDetailPage,
  head: () =>
    routeHead({
      title: "Lead 360 Qualification Workspace | SCRIPE CRM",
      description:
        "Commercial lead qualification, party verification linkage, and deal conversion.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function CrmLeadDetailPage() {
  const params = Route.useParams();
  const { id } = params;
  return (
    <ModuleErrorBoundary moduleName="crmLeads.title">
      <LeadDetailView leadId={decodeURIComponent(id)} />
    </ModuleErrorBoundary>
  );
}
