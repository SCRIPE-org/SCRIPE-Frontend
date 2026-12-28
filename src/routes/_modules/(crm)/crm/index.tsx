import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import DashboardOverviewPending from "@/shell/modules/pending/DashboardOverviewPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { CrmOverviewView } from "@modules/crm";

export const Route = createFileRoute("/_modules/(crm)/crm/")({
  component: CrmPage,
  head: () =>
    routeHead({
      title: "CRM Command Center",
      description:
        "Enterprise sports operations CRM, deals pipeline, contact verification gate, and commercial account management.",
    }),
  pendingComponent: DashboardOverviewPending,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function CrmPage() {
  return (
    <ModuleErrorBoundary moduleName="crm.title">
      <CrmOverviewView />
    </ModuleErrorBoundary>
  );
}
