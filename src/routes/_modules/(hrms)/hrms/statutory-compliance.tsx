import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-hrms/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { StatutoryComplianceView } from "@modules/hrms/statutory-compliance";

export const Route = createFileRoute("/_modules/(hrms)/hrms/statutory-compliance")({
  component: StatutoryCompliancePage,
  head: () =>
    routeHead({
      title: "Tax & Social Insurance Compliance | SCRIPE HRMS",
      description: "Reconciled NOSI social insurance and income tax compliance reports",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function StatutoryCompliancePage() {
  return (
    <ModuleErrorBoundary moduleName="hrms.statutoryCompliance">
      <StatutoryComplianceView />
    </ModuleErrorBoundary>
  );
}
