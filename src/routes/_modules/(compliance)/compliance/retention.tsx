import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/pending/DirectoryPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { RetentionView } from "@modules/compliance/retention";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(compliance)/compliance/retention")({
  component: ComplianceRetentionPage,
  head: () =>
    routeHead({
      title: "Retention Policies",
      description:
        "Manage data retention policies — configure retention periods, expiry actions, and scheduled execution",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function ComplianceRetentionPage() {
  return (
    <ModuleErrorBoundary moduleName="compliance.retentionTitle">
      <RetentionView />
    </ModuleErrorBoundary>
  );
}
