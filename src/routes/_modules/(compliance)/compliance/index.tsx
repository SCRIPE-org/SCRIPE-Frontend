import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import AnalyticsPending from "@/shell/modules/pending/AnalyticsPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ComplianceDashboardView } from "@modules/compliance/dashboard";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(compliance)/compliance/")({
  component: CompliancePage,
  head: () =>
    routeHead({
      title: "Compliance",
      description: "Compliance dashboard — GDPR, CCPA, and data protection overview",
    }),
  pendingComponent: AnalyticsPending,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function CompliancePage() {
  return (
    <ModuleErrorBoundary moduleName="compliance.title">
      <ComplianceDashboardView />
    </ModuleErrorBoundary>
  );
}
