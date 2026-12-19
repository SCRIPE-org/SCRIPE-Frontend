import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-admin)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ReportsView } from "@modules/compliance/reports";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/compliance/reports/")({
  component: ComplianceReportsPage,
  head: () =>
    routeHead({
      title: "Compliance Reports",
      description:
        "Generate and download compliance reports — GDPR, CCPA, DSR summaries, consent audits, and retention analysis",
    }),
  pendingComponent: Loading,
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
