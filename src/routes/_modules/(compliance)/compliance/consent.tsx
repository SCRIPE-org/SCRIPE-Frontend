import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/pending/DirectoryPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ConsentView } from "@modules/compliance/consent";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(compliance)/compliance/consent")({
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
