import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-crm)/crm/leads/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { LeadsView } from "@modules/crm/leads";

export const Route = createFileRoute("/_modules/crm/leads/")({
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
