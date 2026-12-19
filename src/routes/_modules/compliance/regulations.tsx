import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-admin)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { RegulationView } from "@modules/compliance/regulations";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/compliance/regulations")({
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
