import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-crm/crm/leads/detail-id/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { LeadDetailView } from "@modules/crm/leads";

export const Route = createFileRoute("/_modules/(crm)/crm/leads/$id")({
  component: CrmLeadDetailPage,
  head: () =>
    routeHead({
      title: "Lead 360 Qualification Workspace | SCRIPE CRM",
      description:
        "Commercial lead qualification, contact verification linkage, and deal conversion.",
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
