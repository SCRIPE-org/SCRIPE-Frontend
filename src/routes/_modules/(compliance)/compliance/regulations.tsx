import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/pending/DirectoryPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { RegulationView } from "@modules/compliance/regulations";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(compliance)/compliance/regulations")({
  component: RegulationsPage,
  head: () =>
    routeHead({
      title: "Regulations & Frameworks",
      description: "Manage compliance regulations and control frameworks",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function RegulationsPage() {
  return (
    <ModuleErrorBoundary moduleName="compliance.regulations.title">
      <RegulationView />
    </ModuleErrorBoundary>
  );
}
