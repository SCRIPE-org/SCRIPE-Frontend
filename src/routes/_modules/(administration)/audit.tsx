import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/pending/DirectoryPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { AuditView } from "@modules/monitoring/audit";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(administration)/audit")({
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
