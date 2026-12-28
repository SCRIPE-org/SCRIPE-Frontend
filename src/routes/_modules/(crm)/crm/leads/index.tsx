import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-crm/crm/leads/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { LeadsView } from "@modules/crm/leads";

export const Route = createFileRoute("/_modules/(crm)/crm/leads/")({
  component: CrmLeadsPage,
  head: () =>
    routeHead({
      title: "CRM Leads Intake | SCRIPE",
      description:
        "Enterprise sports operations CRM lead intake, qualification, and commercial partner portfolio.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function CrmLeadsPage() {
  return (
    <ModuleErrorBoundary moduleName="crmLeads.title">
      <LeadsView />
    </ModuleErrorBoundary>
  );
}
