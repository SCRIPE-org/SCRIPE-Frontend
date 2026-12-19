import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-admin)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { AuditView } from "@modules/monitoring/audit";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/audit")({
  component: AuditPage,
  head: () =>
    routeHead({
      title: "Audit Log",
      description: "View and search the complete audit trail of all system events",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function AuditPage() {
  return (
    <ModuleErrorBoundary moduleName="audit.title">
      <AuditView />
    </ModuleErrorBoundary>
  );
}
