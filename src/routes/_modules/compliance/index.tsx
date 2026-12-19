import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-admin)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ComplianceDashboardView } from "@modules/compliance/dashboard";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/compliance/")({
  component: CompliancePage,
  head: () =>
    routeHead({
      title: "Compliance",
      description: "Compliance dashboard — GDPR, CCPA, and data protection overview",
    }),
  pendingComponent: Loading,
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
