import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-crm)/crm/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { CrmOverviewView } from "@modules/crm";

export const Route = createFileRoute("/_modules/crm/")({
  component: CrmPage,
  head: () =>
    routeHead({
      title: "CRM Command Center",
      description:
        "Enterprise sports operations CRM, deals pipeline, party verification gate, and commercial account management.",
    }),
  pendingComponent: Loading,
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
