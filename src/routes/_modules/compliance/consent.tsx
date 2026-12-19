import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-admin)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ConsentView } from "@modules/compliance/consent";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/compliance/consent")({
  component: ComplianceConsentPage,
  head: () =>
    routeHead({
      title: "Consent Management",
      description: "Manage data subject consent — grant, withdraw, and audit consent purposes",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function ComplianceConsentPage() {
  return (
    <ModuleErrorBoundary moduleName="compliance.consentTitle">
      <ConsentView />
    </ModuleErrorBoundary>
  );
}
