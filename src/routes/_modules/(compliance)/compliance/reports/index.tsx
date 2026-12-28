import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import AnalyticsPending from "@/shell/modules/pending/AnalyticsPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ReportsView } from "@modules/compliance/reports";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(compliance)/compliance/reports/")({
  component: ComplianceReportsPage,
  head: () =>
    routeHead({
      title: "Compliance Reports",
      description:
        "Generate and download compliance reports — GDPR, CCPA, DSR summaries, consent audits, and retention analysis",
    }),
  pendingComponent: AnalyticsPending,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function ComplianceReportsPage() {
  return (
    <ModuleErrorBoundary moduleName="compliance.reportsTitle">
      <ReportsView />
    </ModuleErrorBoundary>
  );
}
